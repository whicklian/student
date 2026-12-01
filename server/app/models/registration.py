"""CourseRegistration domain model representing student course enrolment per term."""

from datetime import date, timezone
from pydantic import Field
from app.core.constants import RegistrationStatus
from app.models.base import BaseEntity


class CourseRegistration(BaseEntity):
    """Represents a student's formal registration for a course unit in an academic period."""
    student_id: str = Field(..., description="Foreign key reference to Student.")
    course_unit_id: str = Field(..., description="Foreign key reference to CourseUnit.")
    academic_year_id: str = Field(..., description="Foreign key reference to AcademicYear.")
    semester_id: str = Field(..., description="Foreign key reference to Semester.")
    registration_date: date = Field(
        default_factory=lambda: date.today(),
        description="Date registration occurred."
    )
    status: RegistrationStatus = Field(default=RegistrationStatus.REGISTERED, description="Enrolment status.")
    attempt_number: int = Field(default=1, ge=1, description="Attempt number for this course unit.")
