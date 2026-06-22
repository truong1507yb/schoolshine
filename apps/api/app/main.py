import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.api.websocket.chat_ws import router as chat_ws_router
from app.core.config import settings
from app.core.database import init_db


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    await init_db()
    settings.uploads_path.mkdir(parents=True, exist_ok=True)
    if settings.jwt_secret_key == "change-me-in-production":
        logging.getLogger(__name__).warning(
            "JWT_SECRET_KEY is using the insecure default value. "
            "Set JWT_SECRET_KEY in your .env file before deploying to production."
        )
    if not settings.openai_api_key:
        logging.getLogger(__name__).warning(
            "OPENAI_API_KEY is not set. AI features (chat, quiz, image reading) will not work."
        )
    if not settings.tavily_api_key:
        logging.getLogger(__name__).warning(
            "TAVILY_API_KEY is not set. Realtime search and research summary will not work."
        )
    yield


def create_application() -> FastAPI:
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        debug=settings.debug,
        openapi_url=f"{settings.api_prefix}/openapi.json",
        docs_url=f"{settings.api_prefix}/docs",
        redoc_url=f"{settings.api_prefix}/redoc",
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(api_router, prefix=settings.api_prefix)
    app.include_router(chat_ws_router)
    return app


app = create_application()
