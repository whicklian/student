"""Health check and diagnostic response schemas."""

from datetime import datetime
from typing import Dict
from pydantic import BaseModel, Field


class RepositoryDiagnostic(BaseModel):
    """Diagnostic item count for a specific repository."""
    repository: str
    record_count: int


class HealthStatus(BaseModel):
    """Detailed health check diagnostic information."""
    status: str = Field("healthy", description="Operational status: healthy, degraded, or unhealthy.")
    app_name: str = Field(..., description="Application name.")
    version: str = Field(..., description="Application version.")
    environment: str = Field(..., description="Environment (development, testing, production).")
    storage_backend: str = Field(..., description="Configured storage layer (in_memory, supabase, etc.).")
    institution_name: str = Field(..., description="Associated university institution name.")
    institution_code: str = Field(..., description="Institutional abbreviation code.")
    uptime_seconds: float = Field(..., description="Elapsed system uptime in seconds.")
    repository_counts: Dict[str, int] = Field(..., description="Current count of records held in repositories.")
    timestamp: datetime = Field(..., description="Current server UTC timestamp.")


class PingResponse(BaseModel):
    """Lightweight ping probe response."""
    status: str = Field("pong", description="Probe acknowledgement.")
    timestamp: datetime = Field(..., description="Server timestamp.")
