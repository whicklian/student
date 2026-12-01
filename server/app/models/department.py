"""Department domain model representing academic departments within faculties."""

from typing import Optional
from pydantic import Field
from app.core.constants import EntityStatus
from app.models.base import BaseEntity


class Department(BaseEntity):
    """Represents an academic Department within a Faculty."""
    department_code: str = Field(..., description="Unique department code, e.g. CS (Computer Science).")
    department_name: str = Field(..., description="Full title of the department.")
    faculty_id: str = Field(..., description="Foreign key reference to parent Faculty.")
    description: Optional[str] = Field(None, description="Overview of the department.")
    status: EntityStatus = Field(default=EntityStatus.ACTIVE, description="Lifecycle status.")
