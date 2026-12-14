from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.user_profile import UserProfile

router = APIRouter(prefix="/profile", tags=["profile"])


class ProfileUpdate(BaseModel):
    full_name: str | None = None
    phone: str | None = None
    location: str | None = None
    linkedin_url: str | None = None
    portfolio_url: str | None = None
    github_url: str | None = None
    summary: str | None = None
    education: str | None = None
    experience: str | None = None
    skills: str | None = None
    certifications: str | None = None
    years_of_experience: str | None = None
    current_company: str | None = None
    current_title: str | None = None
    expected_salary: str | None = None
    notice_period: str | None = None
    visa_status: str | None = None


class ProfileResponse(BaseModel):
    full_name: str | None = None
    phone: str | None = None
    location: str | None = None
    linkedin_url: str | None = None
    portfolio_url: str | None = None
    github_url: str | None = None
    summary: str | None = None
    education: str | None = None
    experience: str | None = None
    skills: str | None = None
    certifications: str | None = None
    years_of_experience: str | None = None
    current_company: str | None = None
    current_title: str | None = None
    expected_salary: str | None = None
    notice_period: str | None = None
    visa_status: str | None = None
    completion_pct: int = 0

    model_config = {"from_attributes": True}


def _completion(p: UserProfile) -> int:
    fields = [
        p.full_name, p.phone, p.location, p.linkedin_url, p.summary,
        p.education, p.experience, p.skills, p.current_title,
    ]
    filled = sum(1 for f in fields if f)
    return int(filled / len(fields) * 100)


@router.get("", response_model=ProfileResponse)
async def get_profile(
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    row = await db.scalar(select(UserProfile).where(UserProfile.user_id == user["id"]))
    if not row:
        row = UserProfile(user_id=user["id"])
        db.add(row)
        await db.commit()
        await db.refresh(row)
    resp = ProfileResponse.model_validate(row)
    resp.completion_pct = _completion(row)
    return resp


@router.put("", response_model=ProfileResponse)
async def update_profile(
    body: ProfileUpdate,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    row = await db.scalar(select(UserProfile).where(UserProfile.user_id == user["id"]))
    if not row:
        row = UserProfile(user_id=user["id"])
        db.add(row)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(row, field, value)
    await db.commit()
    await db.refresh(row)
    resp = ProfileResponse.model_validate(row)
    resp.completion_pct = _completion(row)
    return resp
