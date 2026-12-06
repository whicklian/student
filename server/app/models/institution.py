"""Institution domain model representing the parent university or higher education institution."""

from typing import Optional
from pydantic import Field
from app.core.constants import EntityStatus
from app.models.base import BaseEntity


class Institution(BaseEntity):
    """Represents a University or Higher Education Institution housing Schools/Faculties."""
    institution_code: str = Field(..., description="Unique institutional code, e.g. NUST, UON, MAK.")
    institution_name: str = Field(..., description="Official full name of the institution.")
    motto: Optional[str] = Field(None, description="Institutional motto.")
    address: Optional[str] = Field(None, description="Physical/postal address.")
    email: Optional[str] = Field(None, description="Official registrar or institutional email.")
    website: Optional[str] = Field(None, description="Official website URL.")
    status: EntityStatus = Field(default=EntityStatus.ACTIVE, description="Lifecycle status.")
