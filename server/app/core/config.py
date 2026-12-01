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

    APP_NAME: str = "University Student Academic Progression & Management System"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api/v1"

    HOST: str = "0.0.0.0"
    PORT: int = 8000
    ALLOWED_ORIGINS: List[str] = ["*"]

    # Storage abstraction: "in_memory" | "supabase" | "postgresql"
    STORAGE_BACKEND: str = "in_memory"

    # Future Supabase / PostgreSQL configuration
    DATABASE_URL: str | None = None
    SUPABASE_URL: str | None = None
    SUPABASE_KEY: str | None = None

    # Academic & Institutional Defaults
    INSTITUTION_NAME: str = "National University of Science and Technology"
    INSTITUTION_CODE: str = "NUST"
    DEFAULT_CURRENCY: str = "UGX"
    DEFAULT_PASSING_MARK: float = 50.0


@lru_cache()
def get_settings() -> Settings:
    """Dependency injector providing cached application settings."""
    return Settings()


settings = get_settings()
