from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.session import ChatSession
from app.models.user import User


async def get_user_session(
    session: AsyncSession,
    *,
    session_id: str,
    user: User,
) -> ChatSession | None:
    result = await session.execute(
        select(ChatSession).where(ChatSession.id == session_id, ChatSession.user_id == user.id)
    )
    return result.scalar_one_or_none()
