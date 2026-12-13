from fastapi import APIRouter
from fastapi.responses import JSONResponse

router = APIRouter(prefix="/agent", tags=["agent"])


@router.post("/run")
async def start_run():
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.get("/run/{run_id}")
async def get_run(run_id: int):
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.post("/run/{run_id}/approve")
async def approve_run(run_id: int):
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.post("/run/{run_id}/cancel")
async def cancel_run(run_id: int):
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.post("/run/{run_id}/fields")
async def provide_fields(run_id: int):
    return JSONResponse({"message": "not implemented"}, status_code=501)
