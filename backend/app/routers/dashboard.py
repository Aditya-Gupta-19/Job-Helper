from fastapi import APIRouter
from fastapi.responses import JSONResponse

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/stats")
async def get_stats():
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.get("/emails")
async def get_emails():
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.get("/applications")
async def get_applications():
    return JSONResponse({"message": "not implemented"}, status_code=501)
