import io
from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.email_log import EmailLog
from app.models.application import Application
from app.models.job import Job
from app.models.recruiter import Recruiter
from app.schemas.dashboard import DashboardStats, EmailLogEntry, ApplicationLogEntry

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=DashboardStats)
async def get_stats(
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    uid = user["id"]
    sent = await db.scalar(
        select(func.count()).select_from(EmailLog).where(
            EmailLog.user_id == uid, EmailLog.status != "pending"
        )
    ) or 0
    replied = await db.scalar(
        select(func.count()).select_from(EmailLog).where(
            EmailLog.user_id == uid, EmailLog.status == "replied"
        )
    ) or 0
    apps = await db.scalar(
        select(func.count()).select_from(Application).where(Application.user_id == uid)
    ) or 0

    return DashboardStats(
        emails_sent=sent,
        emails_replied=replied,
        applications_total=apps,
        response_rate=round(replied / sent, 4) if sent > 0 else 0.0,
    )


@router.get("/emails")
async def get_emails(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    status: str | None = None,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    conditions = [EmailLog.user_id == user["id"]]
    if status:
        conditions.append(EmailLog.status == status)

    q = (
        select(EmailLog, Recruiter.name, Recruiter.email, Recruiter.company)
        .join(Recruiter, EmailLog.recruiter_id == Recruiter.id)
        .where(*conditions)
        .order_by(EmailLog.created_at.desc())
        .offset((page - 1) * per_page).limit(per_page)
    )
    rows = (await db.execute(q)).all()

    total_q = select(func.count()).select_from(EmailLog).where(*conditions)
    total = (await db.execute(total_q)).scalar() or 0

    emails = [
        EmailLogEntry(
            id=log.id, recruiter_name=rname, recruiter_email=remail,
            company=rcompany, status=log.status, source=log.source,
            subject=log.subject, body=log.body_preview,
            sent_at=log.sent_at, replied_at=log.replied_at,
        )
        for log, rname, remail, rcompany in rows
    ]
    return {"emails": emails, "total": total}


@router.get("/applications")
async def get_applications(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    status: str | None = None,
    method: str | None = None,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    conditions = [Application.user_id == user["id"]]
    if status:
        conditions.append(Application.status == status)
    if method:
        conditions.append(Application.method == method)

    q = (
        select(Application, Job.title, Job.company)
        .join(Job, Application.job_id == Job.id)
        .where(*conditions)
        .order_by(Application.created_at.desc())
        .offset((page - 1) * per_page).limit(per_page)
    )
    rows = (await db.execute(q)).all()

    return [
        ApplicationLogEntry(
            id=app.id, job_title=title or "", company=company,
            method=app.method, status=app.status, created_at=app.created_at,
        )
        for app, title, company in rows
    ]


@router.get("/export")
async def export_emails_xlsx(
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    import openpyxl
    q = (
        select(EmailLog, Recruiter.name, Recruiter.email, Recruiter.company)
        .join(Recruiter, EmailLog.recruiter_id == Recruiter.id)
        .where(EmailLog.user_id == user["id"])
        .order_by(EmailLog.created_at.desc())
    )
    rows = (await db.execute(q)).all()

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Email Log"
    ws.append(["Recruiter", "Email", "Company", "Subject", "Status", "Sent At", "Replied At"])
    for log, rname, remail, rcompany in rows:
        ws.append([
            rname, remail, rcompany or "",
            log.subject or "", log.status,
            str(log.sent_at) if log.sent_at else "",
            str(log.replied_at) if log.replied_at else "",
        ])
    for col in ws.columns:
        ws.column_dimensions[col[0].column_letter].width = 20

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=email_tracking.xlsx"},
    )
