"""CourseUnit domain model representing individual credit-bearing courses."""

from typing import Optional
from pydantic import Field
from app.core.constants import EntityStatus
from app.models.base import BaseEntity


class CourseUnit(BaseEntity):
    """Represents an individual course or module offered in a programme."""
    course_code: str = Field(..., description="Unique course identifier code, e.g. CS101, MTH210.")
    course_name: str = Field(..., description="Full title of the course unit.")
    description: Optional[str] = Field(None, description="Course unit synopsis or syllabus.")
    credit_units: int = Field(..., ge=1, le=30, description="Credit weighting (e.g., 3, 4, 5).")
    programme_id: str = Field(..., description="Foreign key reference to primary owning Programme.")
    study_year: int = Field(..., ge=1, le=7, description="Curriculum year in which course is normally taken.")
    semester_designation: int = Field(..., ge=1, le=4, description="Nominal semester (1, 2, or recess).")
    is_core: bool = Field(default=True, description="Whether the course is compulsory or elective.")
    status: EntityStatus = Field(default=EntityStatus.ACTIVE, description="Lifecycle status.")
