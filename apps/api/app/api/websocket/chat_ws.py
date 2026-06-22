import json
import logging

from fastapi import APIRouter, Depends, Query, WebSocket, WebSocketDisconnect, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_user_session
from app.core.database import AsyncSessionLocal
from app.core.security import decode_token
from app.models.message import ChatMessage
from app.models.user import User
from app.schemas.chat import ChatInboundMessage, ChatWsChunk
from app.services.ai.intent_router import intent_router
from app.services.ai.openai_client import openai_service


logger = logging.getLogger(__name__)
router = APIRouter()


async def _resolve_user(token: str, session: AsyncSession) -> User:
    payload = decode_token(token)
    if payload.token_type != "access":
        raise ValueError("Invalid token type")
    user = await session.get(User, payload.sub)
    if user is None:
        raise ValueError("User not found")
    return user


@router.websocket("/ws/chat/{session_id}")
async def chat_socket(
    websocket: WebSocket,
    session_id: str,
    token: str = Query(...),
) -> None:
    await websocket.accept()
    async with AsyncSessionLocal() as session:
        try:
            user = await _resolve_user(token, session)
            chat_session = await get_user_session(session, session_id=session_id, user=user)
            if chat_session is None:
                await websocket.send_json(ChatWsChunk(type="error", content="Session not found").model_dump())
                await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
                return

            while True:
                raw_payload = await websocket.receive_text()
                inbound = ChatInboundMessage.model_validate(json.loads(raw_payload))
                user_message = ChatMessage(
                    session_id=session_id,
                    role="user",
                    content=inbound.content,
                    metadata_json=inbound.metadata,
                )
                session.add(user_message)
                await session.commit()

                response = await intent_router.route(inbound.content, inbound.image_base64)
                await websocket.send_json(ChatWsChunk(type="intent", intent=response.intent).model_dump())
                if response.metadata:
                    await websocket.send_json(
                        ChatWsChunk(type="sources", metadata=response.metadata).model_dump()
                    )

                streamed_text = ""
                async for chunk in openai_service.chunk_text(response.content):
                    streamed_text += chunk
                    await websocket.send_json(ChatWsChunk(type="chunk", content=chunk).model_dump())

                assistant_message = ChatMessage(
                    session_id=session_id,
                    role="assistant",
                    content=streamed_text,
                    intent=response.intent,
                    metadata_json=response.metadata,
                )
                session.add(assistant_message)
                await session.commit()
                await websocket.send_json(ChatWsChunk(type="done", content=streamed_text).model_dump())
        except WebSocketDisconnect:
            logger.info("WebSocket disconnected for session %s", session_id)
        except ValueError as exc:
            logger.warning("WebSocket validation error: %s", exc)
            await websocket.send_json(ChatWsChunk(type="error", content=str(exc)).model_dump())
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        except RuntimeError as exc:
            logger.exception("WebSocket AI service error")
            await websocket.send_json(
                ChatWsChunk(type="error", content=f"Lỗi dịch vụ AI: {exc}").model_dump()
            )
            await websocket.close(code=status.WS_1011_INTERNAL_ERROR)
        except Exception:
            logger.exception("WebSocket chat error")
            await websocket.send_json(
                ChatWsChunk(type="error", content="Đã xảy ra lỗi không mong đợi. Vui lòng thử lại.").model_dump()
            )
            await websocket.close(code=status.WS_1011_INTERNAL_ERROR)
