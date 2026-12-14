from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import JSONResponse
from sqlalchemy import select, inspect
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.job import Job
from app.models.application import Application
from app.models.user_settings import UserSettings
from app.schemas.jobs import JobResponse, JobListResponse, ApplicationResponse
from app.schemas.agent import AgentRunResponse
from app.services.jooble import search_jobs
from app.agent.core import run_agent

router = APIRouter(prefix="/jobs", tags=["jobs"])


@router.get("", response_model=JobListResponse)
async def list_jobs(
    q: str = "",
    location: str = "",
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    keywords = q
    if not keywords:
        row = await db.scalar(select(UserSettings).where(UserSettings.user_id == user["id"]))
        keywords = row.search_role if row else ""
    if not keywords:
        return JobListResponse(jobs=[], total=0, page=page, per_page=per_page)

    from sqlalchemy import func, or_, case

    # Serve from pre-fetched DB first (fast)
    search_terms = [t.strip() for t in keywords.split(",") if t.strip()]
    filters = [
        or_(
            Job.title.ilike(f"%{term}%"),
            Job.role_tag.ilike(f"%{term}%"),
            Job.category.ilike(f"%{term}%"),
        )
        for term in search_terms
    ]
    if location:
        filters.append(Job.location.ilike(f"%{location}%"))

    total_q = select(func.count()).select_from(Job).where(or_(*filters) if filters else True)
    db_total = (await db.execute(total_q)).scalar() or 0

    if db_total > 0:
        result = await db.execute(
            select(Job)
            .where(or_(*filters) if filters else True)
            .order_by(func.coalesce(Job.posted_at, Job.created_at).desc())
            .offset((page - 1) * per_page)
            .limit(per_page)
        )
        jobs = [JobResponse.model_validate(r) for r in result.scalars().all()]
        return JobListResponse(jobs=jobs, total=db_total, page=page, per_page=per_page)

    # Fallback: live fetch from Jooble if DB is empty for this query
    data = await search_jobs(keywords=keywords, location=location, page=page)

    for j in data["jobs"]:
        existing = await db.scalar(select(Job).where(Job.dedup_hash == j["dedup_hash"]))
        if existing:
            for k, v in j.items():
                if k != "dedup_hash":
                    setattr(existing, k, v)
        else:
            db.add(Job(**j))
    await db.commit()

    result = await db.execute(
        select(Job)
        .where(Job.dedup_hash.in_([j["dedup_hash"] for j in data["jobs"]]))
        .order_by(func.coalesce(Job.posted_at, Job.created_at).desc())
        .limit(per_page)
    )
    jobs = [JobResponse.model_validate(r) for r in result.scalars().all()]

    return JobListResponse(jobs=jobs, total=data["total"], page=page, per_page=per_page)


@router.get("/{job_id}", response_model=JobResponse)
async def get_job(
    job_id: int,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    job = await db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return JobResponse.model_validate(job)


@router.post("/{job_id}/apply-link", response_model=ApplicationResponse)
async def apply_link(
    job_id: int,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    job = await db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    app = Application(user_id=user["id"], job_id=job_id, method="direct_link", status="completed")
    db.add(app)
    await db.commit()
    await db.refresh(app)
    return ApplicationResponse.model_validate(app)


@router.post("/{job_id}/apply-agent", response_model=AgentRunResponse)
async def apply_agent(
    job_id: int,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    job = await db.get(Job, job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    context = {"url": job.url, "job_title": job.title, "company": job.company}
    run = await run_agent(db, user["id"], "form_filler", context)
    # Track application
    app = Application(user_id=user["id"], job_id=job_id, method="form_fill", status="in_progress", agent_run_id=run.id)
    db.add(app)
    await db.commit()
    return AgentRunResponse.model_validate(run)


@router.post("/{job_id}/email", response_model=AgentRunResponse)
async def email_recruiter(
    job_id: int,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    job = await db.get(Job, job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    if not job.recruiter_email:
        raise HTTPException(400, "This job has no recruiter email")
    context = {
        "to_email": job.recruiter_email,
        "company": job.company,
        "job_title": job.title,
        "source": "feature_1",
    }
    run = await run_agent(db, user["id"], "gmail_sender", context)
    return AgentRunResponse.model_validate(run)
