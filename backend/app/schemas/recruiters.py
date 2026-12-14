from __future__ import annotations
from datetime import datetime
from pydantic import BaseModel


class RecruiterResponse(BaseModel):
    id: int
    name: str | None = None
    email: str
    company: str | None = None
    rank_score: float
    response_count: int
    category: str | None = None
    linkedin_url: str | None = None
    title: str | None = None
    source: str | None = None

    class Config:
        from_attributes = True


class RecruiterListResponse(BaseModel):
    recruiters: list[RecruiterResponse]
    total: int
    page: int
    per_page: int


class EmailRecruiterRequest(BaseModel):
    subject: str | None = None
    body: str | None = None
