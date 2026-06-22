from datetime import datetime

from pydantic import BaseModel, ConfigDict


class RagDocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    filename: str
    content_type: str
    chunk_count: int
    created_at: datetime
