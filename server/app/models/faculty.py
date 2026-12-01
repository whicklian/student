"""Faculty domain model representing academic faculties/schools."""

from typing import Optional
from pydantic import Field
from app.core.constants import EntityStatus
from app.models.base import BaseEntity


class Faculty(BaseEntity):
    """Represents an academic Faculty / College / School."""
    faculty_code: str = Field(..., description="Unique code for faculty, e.g. FST (Faculty of Science and Tech).")
    faculty_name: str = Field(..., description="Full descriptive name of the faculty.")
    description: Optional[str] = Field(None, description="Detailed overview of the faculty.")
    status: EntityStatus = Field(default=EntityStatus.ACTIVE, description="Lifecycle status.")
