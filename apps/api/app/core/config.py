from functools import lru_cache
from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "SchoolShine API"
    app_version: str = "0.1.0"
    api_prefix: str = "/api"
    debug: bool = False

    database_url: str = "sqlite+aiosqlite:///./schoolshine.db"
    jwt_secret_key: str = Field(
        default="change-me-in-production",
        description="JWT signing secret.",
    )
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7

    openai_api_key: str | None = None
    openai_model: str = "gpt-5.4"
    openai_fallback_model: str = "gpt-5.4-mini"
    openai_embedding_model: str = "text-embedding-3-large"

    ai_provider: str = "openai"
    gemini_api_key: str | None = None
    gemini_model: str = "gemini-2.5-flash"
    gemini_fallback_model: str = "gemini-1.5-flash"
    gemini_embedding_model: str = "text-embedding-004"

    tavily_api_key: str | None = None
    tavily_base_url: str = "https://api.tavily.com"

    chroma_host: str = "chroma"
    chroma_port: int = 8000
    chroma_collection: str = "schoolshine-docs"
    chroma_persist_path: str = "./data/chroma"
    uploads_dir: str = "./data/uploads"

    cors_origins: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator("debug", mode="before")
    @classmethod
    def parse_debug(cls, value: object) -> object:
        if isinstance(value, str):
            lowered = value.strip().lower()
            if lowered in {"release", "prod", "production", "false", "0", "no", "off"}:
                return False
            if lowered in {"debug", "dev", "development", "true", "1", "yes", "on"}:
                return True
        return value

    @property
    def uploads_path(self) -> Path:
        return Path(self.uploads_dir)


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
