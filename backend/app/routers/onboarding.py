from fastapi import APIRouter
from fastapi.responses import JSONResponse

router = APIRouter(prefix="/onboarding", tags=["onboarding"])


@router.post("/role")
async def save_role():
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.post("/gmail")
async def connect_gmail():
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.post("/resume")
async def upload_resume():
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.post("/complete")
async def complete_onboarding():
    return JSONResponse({"message": "not implemented"}, status_code=501)
