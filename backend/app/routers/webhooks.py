from fastapi import APIRouter
from fastapi.responses import JSONResponse

router = APIRouter(prefix="/webhooks", tags=["webhooks"])


@router.post("/gmail")
async def gmail_webhook():
    return JSONResponse({"message": "not implemented"}, status_code=501)
