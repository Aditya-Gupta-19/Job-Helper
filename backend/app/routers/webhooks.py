import base64
import json
import logging
from datetime import datetime, timezone, timedelta

from fastapi import APIRouter, HTTPException, Query, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import async_session
from app.models.gmail_tokens import GmailTokens
from app.models.email_log import EmailLog
from app.models.recruiter import Recruiter
from app.services.gmail import get_gmail_history, refresh_gmail_token
from app.services.notification import create_notification
from app.services.ranking import recalculate_rank

log = logging.getLogger(__name__)
router = APIRouter(prefix="/webhooks", tags=["webhooks"])


@router.post("/gmail")
async def gmail_webhook(request: Request, token: str = Query("")):
    if not settings.pubsub_verification_token or token != settings.pubsub_verification_token:
        raise HTTPException(403, "Invalid verification token")

    body = await request.json()
    raw_data = body.get("message", {}).get("data", "")
    if not raw_data:
        return {"ok": True}

    try:
        decoded = json.loads(base64.b64decode(raw_data))
    except Exception:
        return {"ok": True}

    email_address = decoded.get("emailAddress", "")
    new_history_id = decoded.get("historyId", "")

    if not email_address or not async_session:
        return {"ok": True}

    async with async_session() as db:
        await _process_gmail_notification(db, email_address, new_history_id)

    return {"ok": True}


async def _process_gmail_notification(db: AsyncSession, email_address: str, new_history_id: str):
    tokens = await db.scalar(
        select(GmailTokens).where(GmailTokens.email == email_address)
    )
    if not tokens or not tokens.history_id:
        return

    # Refresh token if expired
    if tokens.token_expiry <= datetime.now(timezone.utc):
        try:
            refreshed = await refresh_gmail_token(tokens.refresh_token)
            tokens.access_token = refreshed["access_token"]
            tokens.token_expiry = datetime.now(timezone.utc) + timedelta(seconds=refreshed.get("expires_in", 3600))
            await db.commit()
        except Exception:
            log.warning("Failed to refresh token for %s", email_address)
            return

    try:
        history = await get_gmail_history(tokens.access_token, tokens.history_id)
    except Exception:
        return

    # ponytail: extract sender emails from history, O(n) scan against email_log. Fine at <1000 emails.
    sender_emails = set()
    for entry in history:
        for msg_added in entry.get("messagesAdded", []):
            headers = msg_added.get("message", {}).get("payload", {}).get("headers", [])
            for h in headers:
                if h.get("name", "").lower() == "from":
                    # Extract email from "Name <email>" format
                    val = h.get("value", "")
                    if "<" in val and ">" in val:
                        sender_emails.add(val.split("<")[1].split(">")[0].lower())
                    else:
                        sender_emails.add(val.strip().lower())

    if not sender_emails:
        # Update history_id even if no matches
        tokens.history_id = new_history_id
        await db.commit()
        return

    # Find email_log entries sent by this user to any of these sender emails
    logs = (await db.execute(
        select(EmailLog).where(
            EmailLog.user_id == tokens.user_id,
            EmailLog.status == "sent",
        )
    )).scalars().all()

    for email_log in logs:
        recruiter = await db.get(Recruiter, email_log.recruiter_id)
        if not recruiter or recruiter.email.lower() not in sender_emails:
            continue

        # Match! Recruiter replied
        email_log.status = "replied"
        email_log.replied_at = datetime.now(timezone.utc)

        recruiter.response_count += 1
        recruiter.last_response_at = datetime.now(timezone.utc)
        await db.commit()

        await recalculate_rank(db, recruiter.id)

        await create_notification(
            db, tokens.user_id, "recruiter_reply",
            title=f"{recruiter.name or recruiter.email} replied!",
            body=f"You got a reply from {recruiter.name or 'a recruiter'} at {recruiter.company or 'their company'}.",
            redirect_url=f"https://mail.google.com",
        )

    tokens.history_id = new_history_id
    await db.commit()
