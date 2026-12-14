import logging
import asyncio
from apscheduler.schedulers.background import BackgroundScheduler

log = logging.getLogger("job_helper.scheduler")
_scheduler: BackgroundScheduler | None = None


def _run_async(coro):
    try:
        loop = asyncio.get_event_loop()
        if loop.is_running():
            asyncio.ensure_future(coro)
        else:
            loop.run_until_complete(coro)
    except RuntimeError:
        asyncio.run(coro)


async def _prefetch_jobs():
    from app.database import async_session
    from app.models.user_settings import UserSettings
    from app.services.jooble import search_jobs
    from app.models.job import Job
    from sqlalchemy import select

    log.info("Scheduled job pre-fetch starting")
    async with async_session() as db:
        rows = (await db.execute(select(UserSettings))).scalars().all()
        roles = set()
        for row in rows:
            if row.search_role:
                for r in row.search_role.split(","):
                    r = r.strip()
                    if r:
                        roles.add(r)

        total_fetched = 0
        for role in roles:
            for pg in range(1, 4):
                try:
                    data = await search_jobs(keywords=role, page=pg)
                    for j in data["jobs"]:
                        existing = await db.scalar(
                            select(Job).where(Job.dedup_hash == j["dedup_hash"])
                        )
                        if existing:
                            for k, v in j.items():
                                if k != "dedup_hash":
                                    setattr(existing, k, v)
                        else:
                            db.add(Job(**j, role_tag=role))
                        total_fetched += 1
                    await db.commit()
                except Exception as e:
                    log.warning("Pre-fetch failed for role '%s' page %d: %s", role, pg, e)

        log.info("Pre-fetched %d jobs across %d roles", total_fetched, len(roles))


def _job_prefetch_wrapper():
    _run_async(_prefetch_jobs())


def start_scheduler():
    global _scheduler
    if _scheduler is not None:
        return
    _scheduler = BackgroundScheduler()
    _scheduler.add_job(_job_prefetch_wrapper, "cron", hour="8,13,18", minute=0, id="prefetch_jobs")
    _scheduler.start()
    log.info("Scheduler started: job pre-fetch at 8am, 1pm, and 6pm")


def stop_scheduler():
    global _scheduler
    if _scheduler:
        _scheduler.shutdown(wait=False)
        _scheduler = None
