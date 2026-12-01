"""Graduation domain models managing degree clearance and eligibility audits."""

from datetime import datetime, timezone
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, Field
from app.core.constants import GraduationEligibilityStatus
from app.models.base import BaseEntity


class GraduationAuditRecord(BaseEntity):
    """Audit snapshot evaluating a student's graduation qualification."""
    student_id: str = Field(..., description="Foreign key reference to Student.")
    programme_id: str = Field(..., description="Foreign key reference to Programme.")
    academic_clearance: bool = Field(default=False, description="Whether all academic requirements are satisfied.")
    financial_clearance: bool = Field(default=False, description="Whether all fees are settled.")
    administrative_holds: List[str] = Field(default_factory=list, description="List of blocking administrative flags.")
    required_credits: int = Field(..., description="Programme required credit units.")
    accumulated_credits: int = Field(..., description="Earned completed credit units.")
    outstanding_course_unit_ids: List[str] = Field(default_factory=list, description="Uncompleted mandatory units.")
    final_cwa: Optional[float] = Field(None, description="Final calculated Cumulative Weighted Average.")
    degree_classification: Optional[str] = Field(None, description="Degree class, e.g. First Class Honours.")
    outstanding_balance: Decimal = Field(default=Decimal("0.00"), description="Outstanding financial debt.")
    eligibility_status: GraduationEligibilityStatus = Field(..., description="Overall graduation standing.")
    audit_notes: str = Field(..., description="Detailed explanation of eligibility decision.")
    graduating_year: Optional[int] = Field(None, description="Graduation cohort year.")
    audited_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        description="Timestamp of graduation audit run."
    )
