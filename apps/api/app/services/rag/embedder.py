from typing import Any, List
import httpx
from llama_index.core.embeddings import BaseEmbedding
from llama_index.embeddings.openai import OpenAIEmbedding
from pydantic import Field

from app.core.config import settings


class GeminiCustomEmbedding(BaseEmbedding):
    api_key: str = Field(description="The Gemini API key")
    model_name: str = Field(default="text-embedding-004", description="The Gemini embedding model name")

    def __init__(self, api_key: str, model_name: str = "text-embedding-004", **kwargs: Any) -> None:
        super().__init__(api_key=api_key, model_name=model_name, **kwargs)

    @classmethod
    def class_name(cls) -> str:
        return "GeminiCustomEmbedding"

    def _get_query_embedding(self, query: str) -> List[float]:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model_name}:embedContent?key={self.api_key}"
        payload = {
            "model": f"models/{self.model_name}",
            "content": {
                "parts": [{"text": query}]
            }
        }
        with httpx.Client() as client:
            response = client.post(url, json=payload, timeout=30.0)
            response.raise_for_status()
            data = response.json()
            return data["embedding"]["values"]

    async def _aget_query_embedding(self, query: str) -> List[float]:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model_name}:embedContent?key={self.api_key}"
        payload = {
            "model": f"models/{self.model_name}",
            "content": {
                "parts": [{"text": query}]
            }
        }
        async with httpx.AsyncClient() as client:
            response = await client.post(url, json=payload, timeout=30.0)
            response.raise_for_status()
            data = response.json()
            return data["embedding"]["values"]

    def _get_text_embedding(self, text: str) -> List[float]:
        return self._get_query_embedding(text)

    async def _aget_text_embedding(self, text: str) -> List[float]:
        return await self._aget_query_embedding(text)


def get_embedding_model() -> BaseEmbedding:
    use_gemini = False
    if settings.ai_provider == "gemini":
        use_gemini = bool(settings.gemini_api_key)
    elif not settings.openai_api_key and settings.gemini_api_key:
        use_gemini = True

    if use_gemini:
        return GeminiCustomEmbedding(
            api_key=settings.gemini_api_key or "",
            model_name=settings.gemini_embedding_model,
        )
    return OpenAIEmbedding(
        api_key=settings.openai_api_key,
        model=settings.openai_embedding_model,
    )
