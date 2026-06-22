from typing import Any, Literal

from pydantic import BaseModel


IntentType = Literal[
    "quiz",
    "rag_lookup",
    "image_reading",
    "realtime_search",
    "research_summary",
    "general_chat",
]


class IntentClassification(BaseModel):
    intent: IntentType
    rationale: str | None = None


class AIResponsePayload(BaseModel):
    intent: IntentType
    content: str
    metadata: dict[str, Any] | None = None
