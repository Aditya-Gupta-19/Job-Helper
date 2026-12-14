from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.recruiter import Recruiter


def _compute_score(recruiter: Recruiter) -> float:
    now = datetime.now(timezone.utc)
    if recruiter.last_response_at:
        days_ago = (now - recruiter.last_response_at).days
        recency = 1.0 if days_ago <= 7 else 0.7 if days_ago <= 30 else 0.3
    else:
        recency = 0.3
    return max(0.0, (recruiter.response_count * 10) * recency - (recruiter.bounce_count * 5))


async def recalculate_rank(session: AsyncSession, recruiter_id: int):
    result = await session.execute(select(Recruiter).where(Recruiter.id == recruiter_id))
    recruiter = result.scalar_one_or_none()
    if not recruiter:
        return
    recruiter.rank_score = _compute_score(recruiter)
    await session.commit()


async def recalculate_all_ranks(session: AsyncSession):
    # ponytail: loads all recruiters into memory. Batch UPDATE if table exceeds ~50K rows.
    result = await session.execute(select(Recruiter).where(Recruiter.is_valid == True))
    for recruiter in result.scalars():
        recruiter.rank_score = _compute_score(recruiter)
    await session.commit()
