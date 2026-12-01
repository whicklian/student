"""Academic Progression domain model capturing automated standing decisions."""

from datetime import datetime, timezone
from typing import List, Optional
from pydantic import BaseModel, Field
from app.core.constants import ProgressionOutcome
from app.models.base import BaseEntity


class ProgressionRule(BaseModel):
    """Institutional academic progression rule configuration."""
    minimum_swa_for_good_standing: float = Field(default=50.0, description="Minimum SWA required.")
    minimum_cwa_for_good_standing: float = Field(default=50.0, description="Minimum CWA required.")
    probation_threshold_cwa: float = Field(default=45.0, description="CWA below which student is placed on probation.")
    max_outstanding_units_allowed: int = Field(default=2, description="Max failed/outstanding units before repeat.")
    max_consecutive_probations: int = Field(default=2, description="Consecutive probations before suspension.")


class ProgressionDecision(BaseEntity):
    """Formal academic progression outcome recorded for a student at an academic milestone."""
    student_id: str = Field(..., description="Foreign key reference to Student.")
    academic_year_id: str = Field(..., description="Foreign key reference to AcademicYear.")
    semester_id: str = Field(..., description="Foreign key reference to Semester.")
    study_year: int = Field(..., ge=1, le=7, description="Study year evaluated.")
    swa: float = Field(..., description="Semester Weighted Average.")
    cwa: float = Field(..., description="Cumulative Weighted Average.")
    attempted_credit_units: int = Field(..., ge=0, description="Units registered/attempted in period.")
    passed_credit_units: int = Field(..., ge=0, description="Units successfully passed in period.")
    cumulative_completed_credit_units: int = Field(..., ge=0, description="Total units completed towards degree.")
    failed_course_unit_ids: List[str] = Field(default_factory=list, description="IDs of failed course units.")
    outcome: ProgressionOutcome = Field(..., description="Automated progression standing decision.")
    decision_reason: str = Field(..., description="Clear explanatory rationale for the outcome.")
    decision_date: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        description="Timestamp when decision was computed."
    )
    is_official: bool = Field(default=False, description="Whether approved by Senate/Academic Board.")
