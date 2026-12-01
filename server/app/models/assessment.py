"""Assessment domain model representing continuous assessment, tests, and exams."""

from datetime import date
from pydantic import Field
from app.core.constants import AssessmentType
from app.models.base import BaseEntity


class Assessment(BaseEntity):
    """Represents an individual assessment component for a course registration."""
    course_registration_id: str = Field(..., description="Foreign key reference to CourseRegistration.")
    assessment_type: AssessmentType = Field(..., description="Type of assessment (e.g. CAT, Coursework, Exam).")
    maximum_marks: float = Field(..., gt=0, le=100.0, description="Maximum possible marks for this component.")
    weight: float = Field(..., gt=0, le=100.0, description="Percentage weight toward final course grade.")
    obtained_marks: float = Field(..., ge=0.0, description="Actual marks obtained by the student.")
    assessment_date: date = Field(default_factory=lambda: date.today(), description="Date assessment took place.")

    @property
    def weighted_contribution(self) -> float:
        """Contribution to 100% course total: (obtained / maximum) * weight."""
        if self.maximum_marks <= 0:
            return 0.0
        return (self.obtained_marks / self.maximum_marks) * self.weight
