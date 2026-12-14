from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.user_settings import UserSettings
from app.models.gmail_tokens import GmailTokens
from app.schemas.auth import UserResponse

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/callback")
async def auth_callback():
    return {"ok": True}


@router.get("/me", response_model=UserResponse)
async def get_me(
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user_id = user["id"]
    email = user.get("email", "")

    row = await db.scalar(select(UserSettings).where(UserSettings.user_id == user_id))
    has_gmail = await db.scalar(
        select(GmailTokens.user_id).where(GmailTokens.user_id == user_id)
    ) is not None

    if row is None:
        # Returning user whose settings row was lost (e.g. DB rebuild):
        # if they have gmail tokens or other data, mark onboarding as done
        row = UserSettings(user_id=user_id, onboarding_done=has_gmail)
        db.add(row)
        await db.commit()
        await db.refresh(row)
    elif not row.onboarding_done and (row.search_role or has_gmail):
        # Settings exist with data but onboarding flag is false — auto-fix
        row.onboarding_done = True
        await db.commit()

    return UserResponse(
        id=str(user_id),
        email=email,
        search_role=row.search_role,
        onboarding_done=row.onboarding_done,
        approval_pref=row.approval_pref,
        resume_url=row.resume_url,
        has_gmail=has_gmail,
    )
