import logging
import json
import sys
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.config import settings
from app.middleware.rate_limit import RateLimitMiddleware
from app.routers import (
    auth, onboarding, jobs, recruiters, agent,
    notifications, dashboard, settings as settings_router, webhooks,
    profile,
)


class JSONFormatter(logging.Formatter):
    def format(self, record):
        return json.dumps({
            "ts": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "msg": record.getMessage(),
            **({"exc": self.formatException(record.exc_info)} if record.exc_info else {}),
        })


handler = logging.StreamHandler(sys.stdout)
handler.setFormatter(JSONFormatter())
logging.basicConfig(level=logging.INFO, handlers=[handler], force=True)
log = logging.getLogger("job_helper")


app = FastAPI(title="Job Helper API", version="1.0.0", redirect_slashes=False)


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})


@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    log.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


@app.on_event("startup")
async def startup():
    required = {"supabase_url": settings.supabase_url, "supabase_service_key": settings.supabase_service_key}
    missing = [k for k, v in required.items() if not v]
    if missing:
        log.error("Missing required env vars: %s", ", ".join(missing))
        raise RuntimeError(f"Missing required env vars: {', '.join(missing)}")
    optional = {"grok_api_key": settings.grok_api_key, "jooble_api_key": settings.jooble_api_key, "cloudflare_browser_wss": settings.cloudflare_browser_wss}
    for k, v in optional.items():
        if not v:
            log.warning("Optional env var %s not set — related features will be unavailable", k)

    from app.database import create_tables, db_dialect, async_session
    if db_dialect == "sqlite":
        await create_tables()
        log.info("SQLite dev database ready")
        from sqlalchemy import select, func
        from app.models.recruiter import Recruiter
        async with async_session() as db:
            count = (await db.execute(select(func.count()).select_from(Recruiter))).scalar() or 0
            if count < 100:
                log.info("Importing recruiters from Excel (current count: %d)", count)
                await _import_recruiters_from_excel(db)

    from app.services.scheduler import start_scheduler
    start_scheduler()


async def _import_recruiters_from_excel(db):
    import pathlib, openpyxl
    from app.models.recruiter import Recruiter
    xlsx = pathlib.Path(__file__).resolve().parent.parent / "data" / "recruiters.xlsx"
    if not xlsx.exists():
        log.warning("Recruiter Excel not found at %s", xlsx)
        return
    wb = openpyxl.load_workbook(xlsx, read_only=True)
    ws = wb.active
    batch, imported = [], 0
    seen_emails = set()
    for row in ws.iter_rows(min_row=3, values_only=True):
        email = str(row[2]).strip().lower() if row[2] else ""
        if not email or "@" not in email or email in seen_emails:
            continue
        seen_emails.add(email)
        name = str(row[3]).strip() if row[3] else ""
        company = str(row[1]).strip() if row[1] else ""
        batch.append(Recruiter(
            name=name, email=email, company=company,
            source="excel_import", rank_score=5.0,
        ))
        if len(batch) >= 500:
            db.add_all(batch)
            await db.flush()
            imported += len(batch)
            batch = []
    if batch:
        db.add_all(batch)
        imported += len(batch)
    await db.commit()
    wb.close()
    log.info("Imported %d recruiters from Excel", imported)


app.add_middleware(RateLimitMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(onboarding.router)
app.include_router(jobs.router)
app.include_router(recruiters.router)
app.include_router(agent.router)
app.include_router(notifications.router)
app.include_router(dashboard.router)
app.include_router(settings_router.router)
app.include_router(webhooks.router)
app.include_router(profile.router)


@app.get("/health")
async def health():
    return {"status": "ok"}
