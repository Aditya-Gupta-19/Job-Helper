from app.config import settings

try:
    from browser_use import Agent as BrowserAgent
    from browser_use import Browser, BrowserConfig
    from langchain_openai import ChatOpenAI
    HAS_BROWSER_USE = True
except ImportError:
    HAS_BROWSER_USE = False


async def execute(user_id, params: dict, db) -> dict:
    url = params["url"]
    fields = params.get("fields", {})

    if not HAS_BROWSER_USE:
        return {"error": "browser-use not installed — run: pip install browser-use langchain-openai"}

    if not settings.cloudflare_browser_wss:
        return {"error": "Cloudflare Browser Run not configured (CLOUDFLARE_BROWSER_WSS)"}

    if not settings.grok_api_key:
        return {"error": "Grok API key not configured"}

    task = f"Go to {url} and fill out the application form"
    if fields:
        task += f" with this information: {fields}"
    task += ". If you encounter a file upload for resume, skip it. Report any fields you could not fill."

    try:
        browser = Browser(config=BrowserConfig(cdp_url=settings.cloudflare_browser_wss))
        llm = ChatOpenAI(
            model="grok-4.1-fast",
            api_key=settings.grok_api_key,
            base_url="https://api.x.ai/v1",
        )
        agent = BrowserAgent(task=task, llm=llm, browser=browser)
        result = await agent.run()

        # ponytail: browser-use returns an AgentHistory; extract what we need
        return {
            "status": "completed",
            "result": str(result),
            "url": url,
        }
    except Exception as e:
        return {"error": str(e), "url": url}
