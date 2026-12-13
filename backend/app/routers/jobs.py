from fastapi import APIRouter
from fastapi.responses import JSONResponse

router = APIRouter(prefix="/jobs", tags=["jobs"])


@router.get("/")
async def list_jobs():
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.get("/{job_id}")
async def get_job(job_id: int):
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.post("/{job_id}/apply-link")
async def apply_link(job_id: int):
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.post("/{job_id}/apply-agent")
async def apply_agent(job_id: int):
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.post("/{job_id}/email")
async def email_recruiter(job_id: int):
    return JSONResponse({"message": "not implemented"}, status_code=501)
