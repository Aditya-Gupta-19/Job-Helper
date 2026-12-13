from fastapi import APIRouter
from fastapi.responses import JSONResponse

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/callback")
async def auth_callback():
    return JSONResponse({"message": "not implemented"}, status_code=501)


@router.get("/me")
async def get_me():
    return JSONResponse({"message": "not implemented"}, status_code=501)
