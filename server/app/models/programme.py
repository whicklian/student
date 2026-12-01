"""Programme domain model representing degrees, diplomas, and academic curricula."""

from typing import Any, Dict, Optional
from pydantic import Field
from app.core.constants import AwardType, EntityStatus
from app.models.base import BaseEntity


class Programme(BaseEntity):
    """Represents an academic degree programme."""
    programme_code: str = Field(..., description="Unique programme identifier code, e.g. BCS, BENG.")
    programme_name: str = Field(..., description="Full academic degree title.")
    department_id: str = Field(..., description="Foreign key reference to host Department.")
    award_type: AwardType = Field(default=AwardType.BACHELORS, description="Degree or diploma level.")
    study_duration: int = Field(..., ge=1, le=7, description="Nominal duration in academic years.")
    required_credit_units: int = Field(..., ge=1, description="Minimum credit units required for graduation.")
    programme_regulations: Dict[str, Any] = Field(
        default_factory=dict,
        description="Configurable institutional rules (grading scale, repeat policy, classification thresholds)."
    )
    status: EntityStatus = Field(default=EntityStatus.ACTIVE, description="Lifecycle status.")
