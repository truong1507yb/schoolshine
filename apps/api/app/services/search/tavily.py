import logging

import httpx

from app.core.config import settings


logger = logging.getLogger(__name__)


class TavilyService:
    async def search(
        self,
        query: str,
        *,
        max_results: int = 3,
        search_depth: str = "basic",
    ) -> str:
        if not settings.tavily_api_key:
            raise RuntimeError("TAVILY_API_KEY chưa được cấu hình. Thêm API key để bật tính năng tìm kiếm.")

        async with httpx.AsyncClient(base_url=settings.tavily_base_url, timeout=30.0) as client:
            response = await client.post(
                "/search",
                headers={"Authorization": f"Bearer {settings.tavily_api_key}"},
                json={
                    "query": query,
                    "max_results": max_results,
                    "search_depth": search_depth,
                },
            )
            response.raise_for_status()
            payload = response.json()

        formatted = []
        for result in payload.get("results", []):
            formatted.append(
                f"Title: {result.get('title')}\nURL: {result.get('url')}\nContent: {result.get('content')}"
            )
        return "\n\n".join(formatted)


tavily_service = TavilyService()
