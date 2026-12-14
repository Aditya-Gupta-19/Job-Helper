from __future__ import annotations
from pydantic import BaseModel


class UserResponse(BaseModel):
    id: str
    email: str
    search_role: str
    onboarding_done: bool
    approval_pref: str
    resume_url: str | None = None
    has_gmail: bool = False


class OnboardingRoleRequest(BaseModel):
    search_role: str


class OnboardingCompleteResponse(BaseModel):
    onboarding_done: bool
