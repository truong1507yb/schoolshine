import json
import logging
from typing import Any

from pydantic import ValidationError

from app.schemas.ai import AIResponsePayload, IntentClassification
from app.services.ai.openai_client import openai_service
from app.services.rag.pipeline import rag_pipeline
from app.services.search.tavily import tavily_service


logger = logging.getLogger(__name__)


class IntentRouter:
    async def _safe_generate(self, *, system_prompt: str, user_prompt: str, fallback: str) -> str:
        try:
            return await openai_service.generate_text(
                system_prompt=system_prompt,
                user_prompt=user_prompt,
            )
        except RuntimeError as exc:
            if fallback:
                return fallback
            raise RuntimeError(str(exc)) from exc

    async def classify(self, content: str, image_base64: str | None = None) -> IntentClassification:
        if image_base64:
            return IntentClassification(intent="image_reading", rationale="Image attachment present.")
        if not openai_service.enabled:
            logger.warning("OpenAI disabled — using keyword-based intent classification.")
            return self._keyword_classify(content, fallback_reason="openai_disabled")
        try:
            result = await openai_service.classify_intent(content, has_image=bool(image_base64))
            return IntentClassification.model_validate(result)
        except (ValidationError, json.JSONDecodeError, RuntimeError):
            logger.warning("Intent classification fallback triggered.", exc_info=True)
            return self._keyword_classify(content, fallback_reason="openai_error")

    def _keyword_classify(self, content: str, *, fallback_reason: str) -> IntentClassification:
        lowered = content.lower()
        if any(keyword in lowered for keyword in ["quiz", "tạo câu hỏi", "ôn tập"]):
            return IntentClassification(intent="quiz", rationale=f"Keyword fallback ({fallback_reason}).")
        if any(keyword in lowered for keyword in ["mới nhất", "hôm nay", "tìm kiếm"]):
            return IntentClassification(intent="realtime_search", rationale=f"Keyword fallback ({fallback_reason}).")
        if any(keyword in lowered for keyword in ["nghiên cứu", "tổng hợp"]):
            return IntentClassification(intent="research_summary", rationale=f"Keyword fallback ({fallback_reason}).")
        if any(keyword in lowered for keyword in ["giải", "cách làm", "tìm"]):
            return IntentClassification(intent="rag_lookup", rationale=f"Keyword fallback ({fallback_reason}).")
        return IntentClassification(intent="general_chat", rationale=f"Default fallback ({fallback_reason}).")

    async def route(
        self,
        content: str,
        image_base64: str | None = None,
    ) -> AIResponsePayload:
        intent = await self.classify(content, image_base64=image_base64)
        if intent.intent == "quiz":
            if not openai_service.enabled:
                raise RuntimeError("OPENAI_API_KEY chưa được cấu hình. Thêm API key để tạo quiz.")
            quiz_schema = (
                'Return JSON with shape {"title": string, "cards": [{"question": string,'
                ' "options": [string], "answer": string, "explanation": string}]}.'
            )
            result = await self._safe_generate(
                system_prompt="You create compact study quiz cards in Vietnamese or English based on user language.",
                user_prompt=f"{content}\n\n{quiz_schema}",
                fallback="",
            )
            return AIResponsePayload(intent=intent.intent, content=result, metadata={"format": "json"})

        if intent.intent == "rag_lookup":
            try:
                contexts = await rag_pipeline.retrieve(content)
            except RuntimeError as exc:
                raise RuntimeError(str(exc)) from exc
            if contexts:
                result = await self._safe_generate(
                    system_prompt=(
                        "Answer the user with the provided study context first. "
                        "Cite relevant snippets briefly and explain the solution steps clearly."
                    ),
                    user_prompt=f"Question: {content}\n\nContext:\n{contexts}",
                    fallback=contexts,
                )
                return AIResponsePayload(
                    intent=intent.intent,
                    content=result,
                    metadata={"sources": "rag"},
                )
            result = await self._safe_generate(
                system_prompt="Answer as a helpful learning assistant.",
                user_prompt=content,
                fallback="OPENAI_API_KEY chưa được cấu hình. Thêm API key để bật tính năng AI.",
            )
            return AIResponsePayload(intent="general_chat", content=result, metadata={"sources": "none"})

        if intent.intent == "image_reading":
            if not openai_service.enabled:
                raise RuntimeError("OPENAI_API_KEY chưa được cấu hình. Thêm API key để đọc ảnh.")
            result = await openai_service.generate_with_image(
                prompt=(
                    "Read the image and answer as a study assistant. "
                    "Extract visible text when helpful, then explain the content."
                ),
                image_base64=image_base64 or "",
            )
            return AIResponsePayload(intent=intent.intent, content=result)

        if intent.intent == "realtime_search":
            search_result = await tavily_service.search(content)  # raises RuntimeError if unconfigured
            result = await self._safe_generate(
                system_prompt=(
                    "Synthesize real-time web search results into a concise answer. "
                    "Mention uncertainty when sources are limited."
                ),
                user_prompt=f"Question: {content}\n\nSearch results:\n{search_result}",
                fallback="",
            )
            return AIResponsePayload(intent=intent.intent, content=result, metadata={"sources": "tavily"})

        if intent.intent == "research_summary":
            search_result = await tavily_service.search(content, max_results=5, search_depth="advanced")  # raises RuntimeError if unconfigured
            try:
                rag_result = await rag_pipeline.retrieve(content)
            except RuntimeError:
                logger.warning("RAG unavailable during research_summary, continuing without it.")
                rag_result = ""
            result = await self._safe_generate(
                system_prompt=(
                    "Produce a structured research summary that combines web findings with internal study material. "
                    "Use sections: Key Findings, Supporting Context, Suggested Next Steps."
                ),
                user_prompt=(
                    f"Topic: {content}\n\nWeb findings:\n{search_result}\n\n"
                    f"Internal context:\n{rag_result or 'No internal context available.'}"
                ),
                fallback=f"Web findings:\n{search_result}\n\nInternal context:\n{rag_result or 'No internal context available.'}",
            )
            return AIResponsePayload(intent=intent.intent, content=result, metadata={"sources": "hybrid"})

        if not openai_service.enabled:
            raise RuntimeError("OPENAI_API_KEY chưa được cấu hình. Thêm API key để bật tính năng chat AI.")
        result = await self._safe_generate(
            system_prompt="You are SchoolShine, an AI learning assistant.",
            user_prompt=content,
            fallback="",
        )
        return AIResponsePayload(intent="general_chat", content=result)


intent_router = IntentRouter()
