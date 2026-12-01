"""AcademicYear domain model representing calendar academic sessions."""

from datetime import date
from pydantic import Field
from app.core.constants import AcademicPeriodStatus
from app.models.base import BaseEntity


class AcademicYear(BaseEntity):
    """Represents an academic year cycle, e.g. 2025/2026."""
    name: str = Field(..., description="Academic year title, e.g. '2025/2026'.")
    start_date: date = Field(..., description="Commencement date of academic year.")
    end_date: date = Field(..., description="Conclusion date of academic year.")
    status: AcademicPeriodStatus = Field(default=AcademicPeriodStatus.PLANNED, description="Period status.")
