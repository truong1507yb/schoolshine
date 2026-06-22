from fastapi import APIRouter

from app.api.routes.auth import router as auth_router
from app.api.routes.chat import router as chat_router
from app.api.routes.rag import router as rag_router
from app.api.v1.router import router as v1_router

api_router = APIRouter()
api_router.include_router(auth_router)
api_router.include_router(chat_router)
api_router.include_router(rag_router)
api_router.include_router(v1_router, prefix="/v1")
