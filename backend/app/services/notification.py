from sqlalchemy.ext.asyncio import AsyncSession
from app.models.notification import Notification


async def create_notification(
    db: AsyncSession, user_id, type: str, title: str,
    body: str | None = None, redirect_url: str | None = None,
):
    n = Notification(user_id=user_id, type=type, title=title, body=body, redirect_url=redirect_url)
    db.add(n)
    await db.commit()
    return n
