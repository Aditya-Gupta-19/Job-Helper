from __future__ import annotations
import uuid
from datetime import datetime
from sqlalchemy import String, Boolean, Integer, Text, DateTime, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base

class UserSettings(Base):
    __tablename__ = "user_settings"

    user_id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True)
    search_role: Mapped[str] = mapped_column(String, nullable=False, default="")
    approval_pref: Mapped[str] = mapped_column(String(10), nullable=False, default="manual")
    onboarding_done: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    resume_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    email_template: Mapped[str | None] = mapped_column(Text, nullable=True, default=(
        "Hi {recruiter_name},\n\n"
        "I'm reaching out regarding {role} opportunities at {company}. "
        "I believe my experience aligns well with your team's needs and I'd love to discuss how I can contribute.\n\n"
        "I've attached my resume for your review. Would you have time for a brief conversation this week?\n\n"
        "Best regards,\n{user_name}"
    ))
    daily_email_limit: Mapped[int] = mapped_column(Integer, nullable=False, default=20)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
