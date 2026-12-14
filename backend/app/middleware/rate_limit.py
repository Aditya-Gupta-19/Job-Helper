import time
from collections import defaultdict
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse


# ponytail: in-memory dict, swap for Redis when horizontal scaling matters
_requests: dict[str, list[float]] = defaultdict(list)
_call_count = 0

GENERAL_LIMIT = 300
AGENT_LIMIT = 20
WINDOW = 60


class RateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        global _call_count
        ip = request.client.host if request.client else "unknown"
        now = time.monotonic()
        path = request.url.path

        limit = AGENT_LIMIT if path.startswith("/agent") else GENERAL_LIMIT
        key = f"{ip}:{path.startswith('/agent')}"

        bucket = _requests[key]
        cutoff = now - WINDOW
        _requests[key] = bucket = [t for t in bucket if t > cutoff]

        if len(bucket) >= limit:
            return JSONResponse(status_code=429, content={"detail": "Rate limit exceeded"})

        bucket.append(now)

        _call_count += 1
        if _call_count % 100 == 0:
            stale = [k for k, v in _requests.items() if not v or v[-1] < cutoff]
            for k in stale:
                del _requests[k]

        return await call_next(request)
