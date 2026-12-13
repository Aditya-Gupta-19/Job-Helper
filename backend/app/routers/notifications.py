from fastapi import APIRouter
from fastapi.responses import JSONResponse

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("/")
async def list_notifications():
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.post("/{notification_id}/read")
async def mark_read(notification_id: int):
    return JSONResponse({"message": "not implemented"}, status_code=501)
