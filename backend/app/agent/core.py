import asyncio
import json
import time
import logging
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.agent_run import AgentRun
from app.models.tool_call import ToolCall
from app.models.user_settings import UserSettings
from app.agent.approval import check_approval
from app.agent.prompts import SYSTEM_PROMPT, TOOLS
from app.agent.tools import gmail_sender, form_filler

log = logging.getLogger(__name__)

TOOL_EXECUTORS = {
    "send_email": gmail_sender.execute,
    "fill_application_form": form_filler.execute,
}

MAX_ITERATIONS = 5


async def _get_grok_client():
    if not settings.grok_api_key:
        raise RuntimeError("Grok API key not configured")
    from openai import AsyncOpenAI
    return AsyncOpenAI(api_key=settings.grok_api_key, base_url="https://api.x.ai/v1")


def _build_user_message(context: dict) -> str:
    parts = []
    if context.get("tool_type") == "gmail_sender" or context.get("to_email"):
        parts.append(f"Send an email to {context.get('to_name', 'the recruiter')} at {context.get('to_email')}.")
        if context.get("company"):
            parts.append(f"Company: {context['company']}")
        if context.get("role"):
            parts.append(f"Role: {context['role']}")
        if context.get("template"):
            parts.append(f"Use this template as a base:\n{context['template']}")
        if context.get("resume_url"):
            parts.append("Attach the user's resume.")
    elif context.get("tool_type") == "form_filler" or context.get("url"):
        parts.append(f"Fill the application form at: {context.get('url')}")
        if context.get("fields"):
            parts.append(f"User info: {json.dumps(context['fields'])}")
    return "\n".join(parts) if parts else json.dumps(context)


DAILY_AUTOMATION_LIMIT = 10


async def _check_daily_limit(db: AsyncSession, user_id) -> bool:
    """Global 10/day limit across all automation actions (email + form fill)."""
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    from sqlalchemy import func
    count = await db.scalar(
        select(func.count()).select_from(AgentRun).where(
            AgentRun.user_id == user_id,
            AgentRun.status.in_(("completed", "running", "approved")),
            AgentRun.created_at >= today_start,
        )
    ) or 0
    return count < DAILY_AUTOMATION_LIMIT


async def _run_agent_bg(run_id: int):
    """Background wrapper — routes to fast path for email, ReAct loop for form fill."""
    from app.database import async_session
    if not async_session:
        return
    async with async_session() as db:
        run = await db.get(AgentRun, run_id)
        if not run or run.status not in ("approved", "running"):
            return
        if run.tool_type == "gmail_sender":
            await _run_email_fast_path(db, run)
        else:
            await _run_react_loop(db, run)


async def _run_email_fast_path(db: AsyncSession, run: AgentRun):
    """Single API call → generate subject+body → send. ~70% fewer tokens than ReAct."""
    run.status = "running"
    run.started_at = datetime.now(timezone.utc)
    await db.commit()

    try:
        client = await _get_grok_client()
    except RuntimeError as e:
        run.status = "failed"
        run.error_message = str(e)
        run.finished_at = datetime.now(timezone.utc)
        await db.commit()
        return

    ctx = run.context
    prompt = f"""Write a professional job inquiry email.
To: {ctx.get('to_name', 'Hiring Manager')} at {ctx.get('company', 'the company')}
Role: {ctx.get('role', 'Software Engineer')}
{"Template to follow:\n" + ctx['template'] if ctx.get('template') else ""}

Respond ONLY with valid JSON: {{"subject": "...", "body": "..."}}
Keep the email concise (under 150 words). Be professional, not generic."""

    try:
        resp = await client.chat.completions.create(
            model="grok-4.1-fast",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=512,
        )
        raw = resp.choices[0].message.content.strip()
        if raw.startswith("```"):
            raw = raw.split("\n", 1)[1].rsplit("```", 1)[0].strip()
        email_data = json.loads(raw)
    except Exception as e:
        run.status = "failed"
        run.error_message = f"Email generation failed: {e}"
        run.finished_at = datetime.now(timezone.utc)
        await db.commit()
        return

    params = {
        "to_email": ctx["to_email"],
        "to_name": ctx.get("to_name", ""),
        "subject": email_data.get("subject", f"Interest in {ctx.get('role', 'open position')}"),
        "body": email_data.get("body", ""),
        "attach_resume": bool(ctx.get("resume_url")),
        "company": ctx.get("company", ""),
    }

    start = time.monotonic()
    result = await gmail_sender.execute(run.user_id, params, db)
    duration_ms = int((time.monotonic() - start) * 1000)

    tc_record = ToolCall(
        agent_run_id=run.id,
        tool_name="send_email",
        input_data=params,
        output_data=result,
        duration_ms=duration_ms,
    )
    db.add(tc_record)

    run.status = "completed" if "error" not in result else "failed"
    run.error_message = result.get("error")
    run.finished_at = datetime.now(timezone.utc)
    await db.commit()


async def _run_react_loop(db: AsyncSession, run: AgentRun):
    run.status = "running"
    run.started_at = datetime.now(timezone.utc)
    await db.commit()

    try:
        client = await _get_grok_client()
    except RuntimeError as e:
        run.status = "failed"
        run.error_message = str(e)
        run.finished_at = datetime.now(timezone.utc)
        await db.commit()
        return

    # Pick only the relevant tool for this run
    tool_filter = {"gmail_sender": "send_email", "form_filler": "fill_application_form"}
    active_tool_name = tool_filter.get(run.tool_type)
    active_tools = [t for t in TOOLS if t["function"]["name"] == active_tool_name] if active_tool_name else TOOLS

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": _build_user_message(run.context)},
    ]

    for iteration in range(MAX_ITERATIONS):
        try:
            resp = await client.chat.completions.create(
                model="grok-4.1-fast",
                messages=messages,
                tools=active_tools,
                tool_choice="auto",
            )
        except Exception as e:
            run.status = "failed"
            run.error_message = f"Grok API error: {e}"
            run.finished_at = datetime.now(timezone.utc)
            await db.commit()
            return

        choice = resp.choices[0]
        msg = choice.message

        if not msg.tool_calls:
            run.status = "completed"
            run.finished_at = datetime.now(timezone.utc)
            await db.commit()
            return

        # Append assistant message with tool calls
        messages.append(msg.model_dump())

        for tc in msg.tool_calls:
            fn_name = tc.function.name
            try:
                fn_args = json.loads(tc.function.arguments)
            except json.JSONDecodeError:
                fn_args = {}

            executor = TOOL_EXECUTORS.get(fn_name)
            if not executor:
                tool_result = {"error": f"Unknown tool: {fn_name}"}
            else:
                start = time.monotonic()
                tool_result = await executor(run.user_id, fn_args, db)
                duration_ms = int((time.monotonic() - start) * 1000)

                tc_record = ToolCall(
                    agent_run_id=run.id,
                    tool_name=fn_name,
                    input_data=fn_args,
                    output_data=tool_result,
                    duration_ms=duration_ms,
                )
                db.add(tc_record)
                await db.commit()

            messages.append({
                "role": "tool",
                "tool_call_id": tc.id,
                "content": json.dumps(tool_result),
            })

    # Hit max iterations
    run.status = "completed"
    run.finished_at = datetime.now(timezone.utc)
    await db.commit()


async def run_agent(db: AsyncSession, user_id, tool_type: str, context: dict) -> AgentRun:
    # Enrich context with user settings
    user_settings = await db.scalar(
        select(UserSettings).where(UserSettings.user_id == user_id)
    )
    if user_settings:
        if not context.get("template") and user_settings.email_template:
            context["template"] = user_settings.email_template
        if not context.get("resume_url") and user_settings.resume_url:
            context["resume_url"] = user_settings.resume_url
        if not context.get("role") and user_settings.search_role:
            context["role"] = user_settings.search_role

    context["tool_type"] = tool_type

    # Enforce 10/day global automation limit
    if not await _check_daily_limit(db, user_id):
        run = AgentRun(
            user_id=user_id, tool_type=tool_type,
            status="failed", context=context,
            error_message="Daily automation limit reached (10/day). Try again tomorrow.",
        )
        db.add(run)
        await db.commit()
        await db.refresh(run)
        return run

    run = AgentRun(user_id=user_id, tool_type=tool_type, status="pending", context=context)
    db.add(run)
    await db.commit()
    await db.refresh(run)

    approval = await check_approval(db, user_id, tool_type, context)

    if approval == "needs_fields":
        return run

    if approval == "needs_approval":
        return run

    run.status = "approved"
    await db.commit()
    asyncio.create_task(_run_agent_bg(run.id))
    return run


async def execute_approved_run(run_id: int):
    await _run_agent_bg(run_id)
