from fastapi import APIRouter
from fastapi.responses import JSONResponse

router = APIRouter(prefix="/recruiters", tags=["recruiters"])


@router.get("/")
async def list_recruiters():
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.post("/{recruiter_id}/email")
async def email_recruiter(recruiter_id: int):
    return JSONResponse({"message": "not implemented"}, status_code=501)
