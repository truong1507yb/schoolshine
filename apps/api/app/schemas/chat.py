from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class ChatSessionCreateRequest(BaseModel):
    title: str = Field(default="New conversation", min_length=1, max_length=255)


class ChatSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    created_at: datetime
    updated_at: datetime


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    role: str
    content: str
    intent: str | None = None
    metadata_json: dict[str, Any] | None = None
    created_at: datetime


class ChatInboundMessage(BaseModel):
    content: str = Field(min_length=1)
    image_base64: str | None = None
    metadata: dict[str, Any] | None = None


class ChatWsChunk(BaseModel):
    type: Literal["chunk", "done", "error", "intent", "sources"]
    content: str | None = None
    intent: str | None = None
    metadata: dict[str, Any] | None = None
