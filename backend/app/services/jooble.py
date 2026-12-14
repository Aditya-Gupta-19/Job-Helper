import hashlib
from datetime import datetime
import httpx
from app.config import settings


def _parse_dt(val):
    if not val:
        return None
    if isinstance(val, datetime):
        return val
    for fmt in ("%Y-%m-%dT%H:%M:%S.%f", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%d"):
        try:
            return datetime.fromisoformat(val.replace("Z", "+00:00"))
        except (ValueError, AttributeError):
            pass
    return None


async def search_jobs(keywords: str, location: str = "", page: int = 1) -> dict:
    url = f"https://jooble.org/api/{settings.jooble_api_key}"
    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.post(url, json={"keywords": keywords, "location": location, "page": page})
        resp.raise_for_status()
        data = resp.json()

    jobs = []
    for j in data.get("jobs", []):
        title = j.get("title", "")
        company = j.get("company", "")
        link = j.get("link", "")
        jobs.append({
            "title": title,
            "company": company,
            "location": j.get("location", ""),
            "url": link,
            "description": j.get("snippet", ""),
            "posted_at": _parse_dt(j.get("updated")),
            "category": j.get("type", ""),
            "dedup_hash": hashlib.sha256(f"{title}{company}{link}".encode()).hexdigest(),
        })
    return {"jobs": jobs, "total": data.get("totalCount", 0)}
