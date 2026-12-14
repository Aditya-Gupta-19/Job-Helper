from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.notification import Notification
from app.schemas.notifications import NotificationResponse, NotificationListResponse

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=NotificationListResponse)
async def list_notifications(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    unread_only: bool = False,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    uid = user["id"]
    conditions = [Notification.user_id == uid]
    if unread_only:
        conditions.append(Notification.is_read == False)

    total = await db.scalar(select(func.count()).select_from(Notification).where(*conditions)) or 0
    unread = await db.scalar(
        select(func.count()).select_from(Notification).where(
            Notification.user_id == uid, Notification.is_read == False
        )
    ) or 0

    rows = (await db.execute(
        select(Notification).where(*conditions)
        .order_by(Notification.created_at.desc())
        .offset((page - 1) * per_page).limit(per_page)
    )).scalars().all()

    return NotificationListResponse(
        notifications=[NotificationResponse.model_validate(r) for r in rows],
        total=total,
        unread_count=unread,
    )


@router.post("/{notification_id}/read")
async def mark_read(
    notification_id: int,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    n = await db.get(Notification, notification_id)
    if not n or str(n.user_id) != user["id"]:
        raise HTTPException(404, "Notification not found")
    n.is_read = True
    await db.commit()
    return {"ok": True}
