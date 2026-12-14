from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import select, func, or_
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.recruiter import Recruiter
from app.models.email_log import EmailLog
from app.schemas.recruiters import RecruiterResponse, RecruiterListResponse
from app.schemas.agent import AgentRunResponse
from app.agent.core import run_agent

router = APIRouter(prefix="/recruiters", tags=["recruiters"])


@router.get("", response_model=RecruiterListResponse)
async def list_recruiters(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    search: str | None = None,
    company: str | None = None,
    category: str | None = None,
    sort: str = Query("rank", pattern="^(rank|name|company|recent)$"),
    db: AsyncSession = Depends(get_db),
    _user: dict = Depends(get_current_user),
):
    conditions = [Recruiter.is_valid == True]
    if search:
        pattern = f"%{search}%"
        conditions.append(or_(
            Recruiter.name.ilike(pattern),
            Recruiter.email.ilike(pattern),
            Recruiter.company.ilike(pattern),
        ))
    if company:
        conditions.append(Recruiter.company.ilike(f"%{company}%"))
    if category:
        conditions.append(Recruiter.category == category)

    total_q = select(func.count()).select_from(Recruiter).where(*conditions)
    total = (await db.execute(total_q)).scalar() or 0

    order = {
        "rank": Recruiter.rank_score.desc(),
        "name": Recruiter.name.asc(),
        "company": Recruiter.company.asc(),
        "recent": Recruiter.created_at.desc(),
    }.get(sort, Recruiter.rank_score.desc())

    rows_q = (
        select(Recruiter)
        .where(*conditions)
        .order_by(order)
        .offset((page - 1) * per_page)
        .limit(per_page)
    )
    rows = (await db.execute(rows_q)).scalars().all()

    return RecruiterListResponse(
        recruiters=[RecruiterResponse.model_validate(r) for r in rows],
        total=total,
        page=page,
        per_page=per_page,
    )


@router.get("/stats")
async def recruiter_stats(
    db: AsyncSession = Depends(get_db),
    _user: dict = Depends(get_current_user),
):
    total = (await db.execute(select(func.count()).select_from(Recruiter).where(Recruiter.is_valid == True))).scalar() or 0
    companies = (await db.execute(select(func.count(func.distinct(Recruiter.company))).where(Recruiter.is_valid == True))).scalar() or 0
    top_companies_q = (
        select(Recruiter.company, func.count().label("cnt"))
        .where(Recruiter.is_valid == True, Recruiter.company.isnot(None), Recruiter.company != "")
        .group_by(Recruiter.company)
        .order_by(func.count().desc())
        .limit(10)
    )
    top = (await db.execute(top_companies_q)).all()
    return {
        "total": total,
        "companies": companies,
        "top_companies": [{"company": c, "count": n} for c, n in top],
    }


@router.post("/seed")
async def seed_recruiters(
    db: AsyncSession = Depends(get_db),
    _user: dict = Depends(get_current_user),
):
    existing = (await db.execute(select(func.count()).select_from(Recruiter))).scalar() or 0
    if existing > 0:
        return {"seeded": 0, "message": "Recruiters already exist"}

    samples = [
        {"name": "Sarah Chen", "email": "sarah.chen@techrecruit.io", "company": "TechRecruit", "rank_score": 9.2, "response_count": 47},
        {"name": "Michael Torres", "email": "m.torres@talentbridge.com", "company": "TalentBridge", "rank_score": 8.8, "response_count": 35},
        {"name": "Priya Sharma", "email": "priya@hireaiglobal.com", "company": "HireAI Global", "rank_score": 8.5, "response_count": 52},
        {"name": "David Park", "email": "dpark@elitetalent.io", "company": "Elite Talent", "rank_score": 8.3, "response_count": 28},
        {"name": "Emma Wilson", "email": "emma.w@stackrecruit.com", "company": "StackRecruit", "rank_score": 8.1, "response_count": 41},
        {"name": "James Liu", "email": "james@devhire.co", "company": "DevHire", "rank_score": 7.9, "response_count": 33},
        {"name": "Aisha Patel", "email": "aisha.patel@nextstep.careers", "company": "NextStep Careers", "rank_score": 7.7, "response_count": 29},
        {"name": "Robert Kim", "email": "rkim@cloudtalent.io", "company": "CloudTalent", "rank_score": 7.5, "response_count": 22},
        {"name": "Lisa Wang", "email": "lisa@airecruiter.com", "company": "AI Recruiter Co", "rank_score": 7.3, "response_count": 38},
        {"name": "Carlos Mendez", "email": "carlos@techbridge.io", "company": "TechBridge", "rank_score": 7.1, "response_count": 19},
        {"name": "Nina Volkov", "email": "nina@globaltech.recruit", "company": "GlobalTech Recruit", "rank_score": 6.9, "response_count": 25},
        {"name": "Tom Anderson", "email": "tom.a@siliconhire.com", "company": "SiliconHire", "rank_score": 6.7, "response_count": 17},
        {"name": "Maya Singh", "email": "maya@talentai.io", "company": "TalentAI", "rank_score": 6.5, "response_count": 31},
        {"name": "Alex Johnson", "email": "alex.j@recruitpro.net", "company": "RecruitPro", "rank_score": 6.3, "response_count": 14},
        {"name": "Rachel Green", "email": "rachel@hiretechfast.com", "company": "HireTech Fast", "rank_score": 6.1, "response_count": 21},
    ]
    for s in samples:
        db.add(Recruiter(**s))
    await db.commit()
    return {"seeded": len(samples), "message": "Sample recruiters added"}


class BulkEmailRequest(BaseModel):
    count: int = Field(default=10, ge=1, le=50)
    custom_subject: str | None = None
    custom_body: str | None = None


@router.get("/bulk-email/preview")
async def bulk_email_preview(
    count: int = Query(10, ge=1, le=50),
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get the top N un-emailed recruiters that would receive bulk emails."""
    emailed_ids = select(EmailLog.recruiter_id).where(EmailLog.user_id == user["id"])
    q = (
        select(Recruiter)
        .where(Recruiter.is_valid == True, ~Recruiter.id.in_(emailed_ids))
        .order_by(Recruiter.rank_score.desc())
        .limit(count)
    )
    rows = (await db.execute(q)).scalars().all()
    return {
        "recruiters": [RecruiterResponse.model_validate(r) for r in rows],
        "count": len(rows),
    }


@router.post("/bulk-email/send")
async def bulk_email_send(
    body: BulkEmailRequest,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Send emails to top N un-emailed recruiters."""
    emailed_ids = select(EmailLog.recruiter_id).where(EmailLog.user_id == user["id"])
    q = (
        select(Recruiter)
        .where(Recruiter.is_valid == True, ~Recruiter.id.in_(emailed_ids))
        .order_by(Recruiter.rank_score.desc())
        .limit(body.count)
    )
    recruiters = (await db.execute(q)).scalars().all()
    if not recruiters:
        raise HTTPException(400, "No un-emailed recruiters available")

    results = []
    for r in recruiters:
        context = {
            "to_email": r.email,
            "to_name": r.name or "",
            "company": r.company or "",
            "source": "bulk_automation",
        }
        if body.custom_subject:
            context["custom_subject"] = body.custom_subject
        if body.custom_body:
            context["custom_body"] = body.custom_body
        try:
            run = await run_agent(db, user["id"], "gmail_sender", context)
            results.append({"recruiter_id": r.id, "name": r.name, "email": r.email, "status": run.status})
        except Exception:
            results.append({"recruiter_id": r.id, "name": r.name, "email": r.email, "status": "failed"})

    return {"sent": len([r for r in results if r["status"] != "failed"]), "total": len(results), "results": results}


@router.post("/{recruiter_id}/email", response_model=AgentRunResponse)
async def email_recruiter(
    recruiter_id: int,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    recruiter = await db.get(Recruiter, recruiter_id)
    if not recruiter:
        raise HTTPException(404, "Recruiter not found")
    context = {
        "to_email": recruiter.email,
        "to_name": recruiter.name or "",
        "company": recruiter.company or "",
        "source": "feature_2",
    }
    run = await run_agent(db, user["id"], "gmail_sender", context)
    return AgentRunResponse.model_validate(run)
