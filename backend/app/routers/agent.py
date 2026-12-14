import asyncio
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.agent_run import AgentRun
from app.models.tool_call import ToolCall
from app.schemas.agent import (
    AgentRunRequest, AgentRunResponse, AgentApproveRequest,
    AgentFieldsRequest, ToolCallResponse,
)
from app.agent.core import run_agent, execute_approved_run, _run_agent_bg
from app.agent.approval import check_approval

router = APIRouter(prefix="/agent", tags=["agent"])


@router.post("/run", response_model=AgentRunResponse)
async def start_run(
    body: AgentRunRequest,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    run = await run_agent(db, user["id"], body.tool_type, dict(body.context))
    return AgentRunResponse.model_validate(run)


@router.get("/run/{run_id}")
async def get_run(
    run_id: int,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    run = await db.get(AgentRun, run_id)
    if not run or str(run.user_id) != user["id"]:
        raise HTTPException(404, "Run not found")

    tool_calls = (await db.execute(
        select(ToolCall).where(ToolCall.agent_run_id == run_id).order_by(ToolCall.called_at)
    )).scalars().all()

    return {
        **AgentRunResponse.model_validate(run).model_dump(),
        "tool_calls": [ToolCallResponse.model_validate(tc).model_dump() for tc in tool_calls],
    }


@router.post("/run/{run_id}/approve", response_model=AgentRunResponse)
async def approve_run(
    run_id: int,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    run = await db.get(AgentRun, run_id)
    if not run or str(run.user_id) != user["id"]:
        raise HTTPException(404, "Run not found")
    if run.status != "pending":
        raise HTTPException(400, f"Run is {run.status}, not pending")

    run.status = "approved"
    await db.commit()
    asyncio.create_task(_run_agent_bg(run.id))
    return AgentRunResponse.model_validate(run)


@router.post("/run/{run_id}/cancel", response_model=AgentRunResponse)
async def cancel_run(
    run_id: int,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    run = await db.get(AgentRun, run_id)
    if not run or str(run.user_id) != user["id"]:
        raise HTTPException(404, "Run not found")
    if run.status not in ("pending", "approved"):
        raise HTTPException(400, f"Cannot cancel run in {run.status} state")

    run.status = "cancelled"
    await db.commit()
    return AgentRunResponse.model_validate(run)


@router.post("/run/{run_id}/fields", response_model=AgentRunResponse)
async def provide_fields(
    run_id: int,
    body: AgentFieldsRequest,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    run = await db.get(AgentRun, run_id)
    if not run or str(run.user_id) != user["id"]:
        raise HTTPException(404, "Run not found")
    if run.status != "pending":
        raise HTTPException(400, f"Run is {run.status}, not pending")

    ctx = dict(run.context)
    ctx.update(body.fields)
    run.context = ctx
    await db.commit()

    approval = await check_approval(db, user["id"], run.tool_type, ctx)
    if approval == "auto_approved":
        run.status = "approved"
        await db.commit()
        asyncio.create_task(_run_agent_bg(run.id))

    return AgentRunResponse.model_validate(run)
