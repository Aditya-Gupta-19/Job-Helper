from fastapi import APIRouter
from fastapi.responses import JSONResponse

router = APIRouter(prefix="/settings", tags=["settings"])


@router.get("/")
async def get_settings():
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.put("/approval")
async def update_approval():
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.put("/template")
async def update_template():
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.put("/role")
async def update_role():
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.delete("/gmail")
async def disconnect_gmail():
    return JSONResponse({"message": "not implemented"}, status_code=501)
