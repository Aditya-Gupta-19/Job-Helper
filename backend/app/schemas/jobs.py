from __future__ import annotations
from datetime import datetime
from pydantic import BaseModel


class JobResponse(BaseModel):
    id: int
    title: str
    company: str | None = None
    location: str | None = None
    url: str
    recruiter_email: str | None = None
    description: str | None = None
    posted_at: datetime | None = None
    category: str | None = None

    class Config:
        from_attributes = True


class JobListResponse(BaseModel):
    jobs: list[JobResponse]
    total: int
    page: int
    per_page: int


class ApplyLinkRequest(BaseModel):
    pass


class ApplicationResponse(BaseModel):
    id: int
    job_id: int
    method: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
