from __future__ import annotations
from datetime import datetime
from typing import Literal
from pydantic import BaseModel


class AgentRunRequest(BaseModel):
    tool_type: Literal["gmail_sender", "form_filler"]
    context: dict = {}


class AgentRunResponse(BaseModel):
    id: int
    tool_type: str
    status: str
    context: dict
    error_message: str | None = None
    started_at: datetime | None = None
    finished_at: datetime | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class AgentApproveRequest(BaseModel):
    pass


class AgentFieldsRequest(BaseModel):
    fields: dict


class ToolCallResponse(BaseModel):
    id: int
    tool_name: str
    input_data: dict | None = None
    output_data: dict | None = None
    duration_ms: int | None = None
    called_at: datetime

    class Config:
        from_attributes = True
