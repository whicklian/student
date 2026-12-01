"""Semester domain model representing terms within an academic year."""

from datetime import date
from pydantic import Field
from app.core.constants import AcademicPeriodStatus
from app.models.base import BaseEntity


class Semester(BaseEntity):
    """Represents a semester or term within an academic year."""
    academic_year_id: str = Field(..., description="Foreign key reference to AcademicYear.")
    semester_number: int = Field(..., ge=1, le=4, description="Semester sequence (1, 2, or 3/recess).")
    start_date: date = Field(..., description="Start date of the semester.")
    end_date: date = Field(..., description="End date of the semester.")
    status: AcademicPeriodStatus = Field(default=AcademicPeriodStatus.PLANNED, description="Period status.")
