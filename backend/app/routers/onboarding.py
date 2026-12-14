from datetime import datetime, timezone, timedelta

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
import httpx

from app.config import settings
from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.user_settings import UserSettings
from app.models.gmail_tokens import GmailTokens
from app.schemas.auth import OnboardingRoleRequest, OnboardingCompleteResponse
from app.services.gmail import exchange_gmail_code, get_gmail_profile
from pydantic import BaseModel

router = APIRouter(prefix="/onboarding", tags=["onboarding"])


class GmailCodeRequest(BaseModel):
    code: str


@router.post("/role")
async def save_role(
    body: OnboardingRoleRequest,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user_id = user["id"]
    row = await db.scalar(select(UserSettings).where(UserSettings.user_id == user_id))
    if row is None:
        row = UserSettings(user_id=user_id, search_role=body.search_role)
        db.add(row)
    else:
        row.search_role = body.search_role
    await db.commit()
    return {"ok": True}


@router.post("/gmail")
async def connect_gmail(
    body: GmailCodeRequest,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user_id = user["id"]
    try:
        tokens = await exchange_gmail_code(body.code)
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=400, detail=f"Gmail token exchange failed: {e.response.text}")

    expiry = datetime.now(timezone.utc) + timedelta(seconds=tokens.get("expires_in", 3600))

    # Fetch Gmail email address for Pub/Sub webhook matching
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
            f"{settings.supabase_url}/storage/v1/object/{storage_path}",
            content=file_bytes,
            headers={
                "Authorization": f"Bearer {settings.supabase_service_key}",
                "apikey": settings.supabase_service_key,
                "Content-Type": content_type,
                "x-upsert": "true",
            },
        )
    if resp.status_code not in (200, 201):
        raise HTTPException(status_code=502, detail="Failed to upload resume to storage")

    public_url = f"{settings.supabase_url}/storage/v1/object/public/{storage_path}"
    row = await db.scalar(select(UserSettings).where(UserSettings.user_id == user_id))
    if row:
        row.resume_url = public_url
        await db.commit()

    return {"resume_url": public_url}


@router.post("/complete", response_model=OnboardingCompleteResponse)
async def complete_onboarding(
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user_id = user["id"]
    row = await db.scalar(select(UserSettings).where(UserSettings.user_id == user_id))
    if row is None:
        raise HTTPException(status_code=400, detail="Complete role step first")
    row.onboarding_done = True
    await db.commit()
    return OnboardingCompleteResponse(onboarding_done=True)
