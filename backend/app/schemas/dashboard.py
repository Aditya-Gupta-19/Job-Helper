from __future__ import annotations
from datetime import datetime
from pydantic import BaseModel


class DashboardStats(BaseModel):
    emails_sent: int
    emails_replied: int
    applications_total: int
    response_rate: float


class EmailLogEntry(BaseModel):
    id: int
    recruiter_name: str | None = None
    recruiter_email: str
    company: str | None = None
    status: str
    source: str
    subject: str | None = None
    body: str | None = None
    sent_at: datetime | None = None
    replied_at: datetime | None = None

    class Config:
        from_attributes = True


class ApplicationLogEntry(BaseModel):
    id: int
    job_title: str
    company: str | None = None
    method: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
