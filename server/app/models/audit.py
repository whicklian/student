"""AuditLog domain model recording institutional actions in real time."""

from datetime import datetime, timezone
from typing import Any, Dict, Optional
from pydantic import Field
from app.models.base import BaseEntity


class AuditLog(BaseEntity):
    """Immutable audit record for academic, financial, and administrative actions."""
    event_type: str = Field(..., description="Action identifier, e.g. RESULT_PUBLISHED, PAYMENT_VERIFIED.")
    entity_type: str = Field(..., description="Domain entity type, e.g. Student, Result, Payment.")
    entity_id: str = Field(..., description="Primary ID of the affected entity.")
    actor: str = Field(default="SYSTEM", description="Actor or role performing the action.")
    summary: str = Field(..., description="Human-readable summary of the event.")
    details: Dict[str, Any] = Field(default_factory=dict, description="Structured audit payload.")
    event_timestamp: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        description="UTC timestamp of the event."
    )
