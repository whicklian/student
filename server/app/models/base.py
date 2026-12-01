"""Base entity definitions for domain models.
All entities inherit stable identifiers, timestamping, and JSON-readiness.
"""

from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4
from pydantic import BaseModel, ConfigDict, Field


class BaseEntity(BaseModel):
    """Abstract domain model base providing identity and temporal tracking.
    Matches future PostgreSQL / Supabase primary key and audit column patterns.
    """
    model_config = ConfigDict(
        from_attributes=True,
        validate_assignment=True
    )

    id: str = Field(default_factory=lambda: str(uuid4()), description="Primary unique entity identifier (UUIDv4).")
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        description="Timestamp when the record was created in UTC."
    )
    updated_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        description="Timestamp when the record was last modified in UTC."
    )
