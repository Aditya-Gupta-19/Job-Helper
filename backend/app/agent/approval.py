from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.agent_run import AgentRun
from app.models.user_settings import UserSettings

REQUIRED_FIELDS = {
    "gmail_sender": ["to_email"],
    "form_filler": ["url"],
}


async def check_approval(db: AsyncSession, user_id, tool_type: str, context: dict) -> str:
    missing = [f for f in REQUIRED_FIELDS.get(tool_type, []) if not context.get(f)]
    if missing:
        return "needs_fields"

    settings = await db.scalar(
        select(UserSettings).where(UserSettings.user_id == user_id)
    )

    has_prior = await db.scalar(
        select(func.count()).select_from(AgentRun).where(
            AgentRun.user_id == user_id,
            AgentRun.tool_type == tool_type,
            AgentRun.status == "completed",
        )
    )

    if not has_prior:
        return "needs_approval"

    if settings and settings.approval_pref == "auto":
        return "auto_approved"

    return "needs_approval"
