from datetime import datetime, timezone, timedelta

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel
import httpx

from app.config import settings as app_settings
from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.user_settings import UserSettings
from app.models.gmail_tokens import GmailTokens
from app.services.gmail import exchange_gmail_code, get_gmail_profile

router = APIRouter(prefix="/settings", tags=["settings"])


class ApprovalUpdate(BaseModel):
    approval_pref: str


class TemplateUpdate(BaseModel):
    email_template: str


class RoleUpdate(BaseModel):
    search_role: str


class GmailConnectRequest(BaseModel):
    code: str
    redirect_uri: str | None = None


async def _get_settings(user_id: str, db: AsyncSession) -> UserSettings:
    row = await db.scalar(select(UserSettings).where(UserSettings.user_id == user_id))
    if row is None:
        raise HTTPException(status_code=404, detail="Settings not found")
    return row


@router.get("")
async def get_settings(
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    row = await _get_settings(user["id"], db)
    has_gmail = await db.scalar(
        select(GmailTokens.user_id).where(GmailTokens.user_id == user["id"])
    ) is not None
    return {
        "search_role": row.search_role,
        "approval_pref": row.approval_pref,
        "email_template": row.email_template,
        "daily_email_limit": row.daily_email_limit,
        "resume_url": row.resume_url,
        "onboarding_done": row.onboarding_done,
        "has_gmail": has_gmail,
    }


@router.put("/approval")
async def update_approval(
    body: ApprovalUpdate,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    row = await _get_settings(user["id"], db)
    row.approval_pref = body.approval_pref
    await db.commit()
    return {"ok": True}


@router.put("/template")
async def update_template(
    body: TemplateUpdate,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    row = await _get_settings(user["id"], db)
    row.email_template = body.email_template
    await db.commit()
    return {"ok": True}


@router.put("/role")
async def update_role(
    body: RoleUpdate,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    row = await _get_settings(user["id"], db)
    row.search_role = body.search_role
    await db.commit()
    return {"ok": True}


@router.post("/gmail")
async def connect_gmail(
    body: GmailConnectRequest,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user_id = user["id"]
    try:
        tokens = await exchange_gmail_code(body.code, body.redirect_uri)
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=400, detail=f"Gmail token exchange failed: {e.response.text}")

    expiry = datetime.now(timezone.utc) + timedelta(seconds=tokens.get("expires_in", 3600))

    gmail_email = None
    try:
        profile = await get_gmail_profile(tokens["access_token"])
        gmail_email = profile.get("emailAddress")
    except Exception:
        pass

    existing = await db.scalar(select(GmailTokens).where(GmailTokens.user_id == user_id))
    if existing:
        existing.access_token = tokens["access_token"]
        existing.refresh_token = tokens.get("refresh_token", existing.refresh_token)
        existing.token_expiry = expiry
        if gmail_email:
            existing.email = gmail_email
    else:
        db.add(GmailTokens(
            user_id=user_id,
            email=gmail_email,
            access_token=tokens["access_token"],
            refresh_token=tokens["refresh_token"],
            token_expiry=expiry,
        ))
    await db.commit()
    return {"ok": True}


@router.delete("/gmail")
async def disconnect_gmail(
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await db.execute(delete(GmailTokens).where(GmailTokens.user_id == user["id"]))
    await db.commit()
    return {"ok": True}


@router.post("/resume")
async def upload_resume(
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user_id = user["id"]
    file_bytes = await file.read()
    content_type = file.content_type or "application/pdf"
    storage_path = f"resumes/{user_id}/resume.pdf"

    async with httpx.AsyncClient() as client:
        resp = await client.put(
            f"{app_settings.supabase_url}/storage/v1/object/{storage_path}",
            content=file_bytes,
            headers={
                "Authorization": f"Bearer {app_settings.supabase_service_key}",
                "apikey": app_settings.supabase_service_key,
                "Content-Type": content_type,
                "x-upsert": "true",
            },
        )
    if resp.status_code not in (200, 201):
        raise HTTPException(status_code=502, detail="Failed to upload resume to storage")

    public_url = f"{app_settings.supabase_url}/storage/v1/object/public/{storage_path}"
    row = await db.scalar(select(UserSettings).where(UserSettings.user_id == user_id))
    if row:
        row.resume_url = public_url
        await db.commit()
    return {"resume_url": public_url}
