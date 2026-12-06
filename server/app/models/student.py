"""Student domain model representing enrolled learners."""

from datetime import date
from typing import List, Optional
from pydantic import EmailStr, Field
from app.core.constants import Gender, StudentStatus
from app.models.base import BaseEntity


class Student(BaseEntity):
    """Represents an admitted and enrolled student in the institution."""
    registration_number: str = Field(..., description="Unique institutional student registration number.")
    first_name: str = Field(..., min_length=1, description="Student's legal first name.")
    middle_name: Optional[str] = Field(None, description="Student's optional middle name.")
    last_name: str = Field(..., min_length=1, description="Student's legal surname / family name.")
    gender: Gender = Field(..., description="Gender.")
    date_of_birth: date = Field(..., description="Date of birth.")
    email: EmailStr = Field(..., description="Primary contact or institutional email address.")
    phone_number: Optional[str] = Field(None, description="Primary contact telephone number.")
    admission_date: date = Field(..., description="Official university admission date.")
    admission_year: int = Field(..., ge=1900, le=2100, description="Admission academic year calendar year.")
    programme_id: str = Field(..., description="Foreign key reference to enrolled Programme.")
    current_study_year: int = Field(default=1, ge=1, le=7, description="Current study year (1, 2, 3, etc.).")
    student_status: StudentStatus = Field(default=StudentStatus.ACTIVE, description="Academic status.")
    administrative_holds: List[str] = Field(
        default_factory=list,
        description="Active administrative holds (e.g. Library Hold, Disciplinary Hold) blocking graduation."
    )

    @property
    def full_name(self) -> str:
        """Formatted full name."""
        if self.middle_name:
            return f"{self.first_name} {self.middle_name} {self.last_name}"
        return f"{self.first_name} {self.last_name}"
