"""Configuration settings using Pydantic Settings.
Reads environment variables with fallback defaults.
"""

from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application runtime settings."""
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore"
    )

    APP_NAME: str = "MMUST — University Student Academic Progression & Management System"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api/v1"

    HOST: str = "0.0.0.0"
    PORT: int = 8000
    ALLOWED_ORIGINS: List[str] = ["*"]

    # Storage abstraction: "in_memory" | "supabase" | "postgresql"
    STORAGE_BACKEND: str = "in_memory"

    # Real-Time Redis Pub/Sub & Caching
    REDIS_URL: str = "redis://127.0.0.1:6379/0"
    REDIS_CHANNEL: str = "mmust:realtime:events"
    REDIS_ENABLED: bool = True

    # Future Supabase / PostgreSQL configuration
    DATABASE_URL: str | None = None
    SUPABASE_URL: str | None = None
    SUPABASE_KEY: str | None = None

    # Academic & Institutional Defaults (MMUST)
    INSTITUTION_NAME: str = "Masinde Muliro University of Science and Technology"
    INSTITUTION_CODE: str = "MMUST"
    INSTITUTION_MOTTO: str = "University of Choice"
    DEFAULT_CURRENCY: str = "KES"
    DEFAULT_PASSING_MARK: float = 40.0


@lru_cache()
def get_settings() -> Settings:
    """Dependency injector providing cached application settings."""
    return Settings()


settings = get_settings()
