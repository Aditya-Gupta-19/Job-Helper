from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routers import (
    auth, onboarding, jobs, recruiters, agent,
    notifications, dashboard, settings as settings_router, webhooks,
)

app = FastAPI(title="Job Helper API", version="1.0.0")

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


@app.get("/health")
async def health():
    return {"status": "ok"}
