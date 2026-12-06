"""Faculty / School domain model representing academic schools, faculties, colleges, or institutes."""

from typing import Optional
from pydantic import Field
from app.core.constants import AcademicUnitType, EntityStatus
from app.models.base import BaseEntity


class Faculty(BaseEntity):
    """Represents an academic School, Faculty, College, or Institute within an Institution."""
    faculty_code: str = Field(..., description="Unique code for school/faculty, e.g. SCI, ENG, FST.")
    faculty_name: str = Field(..., description="Full descriptive name of the school/faculty.")
    institution_id: Optional[str] = Field(None, description="Foreign key reference to parent Institution.")
    unit_type: AcademicUnitType = Field(
        default=AcademicUnitType.SCHOOL,
        description="Academic division type (SCHOOL, FACULTY, COLLEGE, INSTITUTE)."
    )
    dean_name: Optional[str] = Field(None, description="Name of the Dean or Head of School.")
    description: Optional[str] = Field(None, description="Detailed overview of the school/faculty.")
    status: EntityStatus = Field(default=EntityStatus.ACTIVE, description="Lifecycle status.")


# Alias for institutions organized by Schools
School = Faculty
