import base64
import json
import time
from datetime import datetime, timezone, timedelta
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.application import MIMEApplication

import httpx
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.gmail_tokens import GmailTokens
from app.models.email_log import EmailLog
from app.models.recruiter import Recruiter
from app.models.user_settings import UserSettings
from app.services.gmail import refresh_gmail_token

GMAIL_SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send"


async def execute(user_id, params: dict, db: AsyncSession) -> dict:
    to_email = params["to_email"]
    subject = params["subject"]
    body = params["body"]
    attach_resume = params.get("attach_resume", False)

    tokens = await db.scalar(
        select(GmailTokens).where(GmailTokens.user_id == user_id)
    )
    if not tokens:
        return {"error": "Gmail not connected"}

    # Check daily limit
    user_settings = await db.scalar(
        select(UserSettings).where(UserSettings.user_id == user_id)
    )
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    sent_today = await db.scalar(
        select(func.count()).select_from(EmailLog).where(
            EmailLog.user_id == user_id,
            EmailLog.sent_at >= today_start,
        )
    ) or 0
    limit = user_settings.daily_email_limit if user_settings else 20
    if sent_today >= limit:
        return {"error": f"Daily email limit reached ({limit})"}

    # Refresh token if expired
    if tokens.token_expiry <= datetime.now(timezone.utc):
        refreshed = await refresh_gmail_token(tokens.refresh_token)
        tokens.access_token = refreshed["access_token"]
        tokens.token_expiry = datetime.now(timezone.utc) + timedelta(seconds=refreshed.get("expires_in", 3600))
        await db.commit()

    # Build MIME message
    msg = MIMEMultipart()
    msg["to"] = to_email
    msg["subject"] = subject
    msg.attach(MIMEText(body, "plain"))

    if attach_resume and user_settings and user_settings.resume_url:
        try:
            async with httpx.AsyncClient() as client:
                resp = await client.get(user_settings.resume_url)
                resp.raise_for_status()
                attachment = MIMEApplication(resp.content, Name="resume.pdf")
                attachment["Content-Disposition"] = 'attachment; filename="resume.pdf"'
                msg.attach(attachment)
        except Exception:
            pass  # ponytail: skip attachment on failure, email still sends

    raw = base64.urlsafe_b64encode(msg.as_bytes()).decode()

    async with httpx.AsyncClient() as client:
        resp = await client.post(
            GMAIL_SEND_URL,
            headers={"Authorization": f"Bearer {tokens.access_token}"},
            json={"raw": raw},
        )

    if resp.status_code != 200:
        return {"error": f"Gmail API error: {resp.status_code}", "detail": resp.text}

    gmail_msg_id = resp.json().get("id", "")

    # Find or create recruiter, then log the email
    recruiter = await db.scalar(
        select(Recruiter).where(Recruiter.email == to_email)
    )
    if not recruiter:
        recruiter = Recruiter(
            email=to_email,
            name=params.get("to_name", ""),
            company=params.get("company", ""),
            source="agent_discovered",
        )
        db.add(recruiter)
        await db.commit()
        await db.refresh(recruiter)

    log = EmailLog(
        user_id=user_id,
        recruiter_id=recruiter.id,
        gmail_msg_id=gmail_msg_id,
        status="sent",
        source=params.get("source", "feature_2"),
        subject=subject,
        body_preview=body[:200],
        sent_at=datetime.now(timezone.utc),
    )
    db.add(log)
    await db.commit()

    return {"gmail_msg_id": gmail_msg_id, "status": "sent"}
