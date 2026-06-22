import asyncio
import base64
import json
import logging
from collections.abc import AsyncIterator
from typing import Any

import httpx
from openai import APIError, AsyncOpenAI

from app.core.config import settings

logger = logging.getLogger(__name__)


class OpenAIService:
    def __init__(self) -> None:
        self._client = AsyncOpenAI(api_key=settings.openai_api_key) if settings.openai_api_key else None

    @property
    def use_gemini(self) -> bool:
        if settings.ai_provider == "gemini":
            return bool(settings.gemini_api_key)
        # Auto-detect fallback
        if not settings.openai_api_key and settings.gemini_api_key:
            return True
        return False

    @property
    def enabled(self) -> bool:
        if self.use_gemini:
            return bool(settings.gemini_api_key)
        return self._client is not None

    async def classify_intent(self, message: str, has_image: bool) -> dict[str, Any]:
        if not self.enabled:
            return {"intent": "general_chat", "rationale": "AI service is not configured."}

        if self.use_gemini:
            return await self._gemini_classify_intent(message, has_image)

        prompt = (
            "Classify the user's message into exactly one intent from this list: "
            "quiz, rag_lookup, image_reading, realtime_search, research_summary, general_chat. "
            "Return strict JSON with keys intent and rationale. "
            "Choose image_reading when an image is attached. "
            "Choose quiz for quiz/tạo câu hỏi/ôn tập. "
            "Choose rag_lookup for giải/cách làm/tìm when the user likely needs internal knowledge. "
            "Choose realtime_search for mới nhất/hôm nay/tìm kiếm/current events. "
            "Choose research_summary for nghiên cứu/tổng hợp/deep synthesis. "
            "Choose general_chat otherwise."
        )
        response = await self._client.responses.create(
            model=settings.openai_fallback_model,
            input=[
                {"role": "system", "content": prompt},
                {
                    "role": "user",
                    "content": f"has_image={has_image}\nmessage={message}",
                },
            ],
        )
        text = response.output_text or '{"intent":"general_chat","rationale":"No output."}'
        return json.loads(text)

    async def _gemini_classify_intent(self, message: str, has_image: bool) -> dict[str, Any]:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_fallback_model}:generateContent?key={settings.gemini_api_key}"
        prompt = (
            "Classify the user's message into exactly one intent from this list: "
            "quiz, rag_lookup, image_reading, realtime_search, research_summary, general_chat. "
            "Return strict JSON with keys intent and rationale. "
            "Choose image_reading when an image is attached. "
            "Choose quiz for quiz/tạo câu hỏi/ôn tập. "
            "Choose rag_lookup for giải/cách làm/tìm when the user likely needs internal knowledge. "
            "Choose realtime_search for mới nhất/hôm nay/tìm kiếm/current events. "
            "Choose research_summary for nghiên cứu/tổng hợp/deep synthesis. "
            "Choose general_chat otherwise."
        )
        payload = {
            "contents": [
                {
                    "role": "user",
                    "parts": [{"text": f"has_image={has_image}\nmessage={message}"}]
                }
            ],
            "systemInstruction": {
                "parts": [{"text": prompt}]
            },
            "generationConfig": {
                "responseMimeType": "application/json"
            }
        }
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(url, json=payload, timeout=30.0)
                response.raise_for_status()
                data = response.json()
                try:
                    text = data["candidates"][0]["content"]["parts"][0]["text"]
                except (KeyError, IndexError):
                    text = '{"intent": "general_chat", "rationale": "Failed to parse Gemini response."}'
                return json.loads(text)
        except httpx.HTTPError as exc:
            raise RuntimeError(f"Gemini API request failed: {exc}") from exc

    async def generate_text(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str | None = None,
    ) -> str:
        if not self.enabled:
            raise RuntimeError("AI API key is not configured.")

        if self.use_gemini:
            return await self._gemini_generate_text(system_prompt, user_prompt, model)

        chosen_model = model or settings.openai_model
        try:
            response = await self._client.responses.create(
                model=chosen_model,
                input=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            )
            return response.output_text
        except APIError:
            if chosen_model == settings.openai_model and settings.openai_fallback_model != chosen_model:
                logger.warning("Primary model failed, retrying with fallback model.", exc_info=True)
                fallback = await self._client.responses.create(
                    model=settings.openai_fallback_model,
                    input=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                )
                return fallback.output_text
            raise

    async def _gemini_generate_text(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str | None = None,
    ) -> str:
        chosen_model = model or settings.gemini_model
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{chosen_model}:generateContent?key={settings.gemini_api_key}"
        payload = {
            "contents": [
                {
                    "role": "user",
                    "parts": [{"text": user_prompt}]
                }
            ],
            "systemInstruction": {
                "parts": [{"text": system_prompt}]
            }
        }
        try:
            try:
                async with httpx.AsyncClient() as client:
                    response = await client.post(url, json=payload, timeout=60.0)
                    response.raise_for_status()
                    data = response.json()
                    return data["candidates"][0]["content"]["parts"][0]["text"]
            except Exception as exc:
                if chosen_model == settings.gemini_model and settings.gemini_fallback_model != chosen_model:
                    logger.warning("Primary Gemini model failed, retrying with fallback model.", exc_info=True)
                    fallback_url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_fallback_model}:generateContent?key={settings.gemini_api_key}"
                    async with httpx.AsyncClient() as client:
                        response = await client.post(fallback_url, json=payload, timeout=60.0)
                        response.raise_for_status()
                        data = response.json()
                        return data["candidates"][0]["content"]["parts"][0]["text"]
                raise
        except httpx.HTTPError as exc:
            raise RuntimeError(f"Gemini API request failed: {exc}") from exc

    async def generate_with_image(self, prompt: str, image_base64: str) -> str:
        if not self.enabled:
            raise RuntimeError("AI API key is not configured.")

        if self.use_gemini:
            return await self._gemini_generate_with_image(prompt, image_base64)

        # Validate the image payload before sending it to the API.
        base64.b64decode(image_base64, validate=True)
        response = await self._client.responses.create(
            model=settings.openai_model,
            input=[
                {
                    "role": "user",
                    "content": [
                        {"type": "input_text", "text": prompt},
                        {
                            "type": "input_image",
                            "image_url": f"data:image/png;base64,{image_base64}",
                        },
                    ],
                }
            ],
        )
        return response.output_text

    async def _gemini_generate_with_image(self, prompt: str, image_base64: str) -> str:
        base64.b64decode(image_base64, validate=True)
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent?key={settings.gemini_api_key}"
        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": prompt},
                        {
                            "inlineData": {
                                "mimeType": "image/png",
                                "data": image_base64
                            }
                        }
                    ]
                }
            ]
        }
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(url, json=payload, timeout=60.0)
                response.raise_for_status()
                data = response.json()
                return data["candidates"][0]["content"]["parts"][0]["text"]
        except httpx.HTTPError as exc:
            raise RuntimeError(f"Gemini API request failed: {exc}") from exc

    async def chunk_text(self, text: str, chunk_size: int = 4) -> AsyncIterator[str]:
        for start in range(0, len(text), chunk_size):
            yield text[start : start + chunk_size]
            await asyncio.sleep(0.015)


openai_service = OpenAIService()

