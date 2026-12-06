"""Special & Supplementary Examination domain models."""

from datetime import datetime, timezone
from typing import Optional
from pydantic import Field
from app.core.constants import SpecialExamStatus
from app.models.base import BaseEntity


class SpecialExamApplication(BaseEntity):
    """Represents a student's formal application to sit a Special Examination.
    Special exams are granted for valid documented reasons (medical emergency, bereavement, official duty)
    and are graded as a first sitting without supplementary mark capping.
    """
    student_id: str = Field(..., description="Foreign key reference to Student.")
    course_registration_id: str = Field(..., description="Original CourseRegistration for the missed exam.")
    course_unit_id: str = Field(..., description="Foreign key reference to CourseUnit.")
    academic_year_id: str = Field(..., description="AcademicYear of the missed exam.")
    semester_id: str = Field(..., description="Semester of the missed exam.")
    reason: str = Field(..., min_length=5, description="Documented reason (e.g. medical, compassionate, official duty).")
    supporting_document_ref: Optional[str] = Field(None, description="Reference to medical/official evidence document.")
    status: SpecialExamStatus = Field(default=SpecialExamStatus.APPLIED, description="Application approval status.")
    reviewed_by: Optional[str] = Field(None, description="Dean/Registrar who reviewed the application.")
    review_notes: Optional[str] = Field(None, description="Approval or rejection remarks.")
    decision_date: Optional[datetime] = Field(None, description="Timestamp of approval/rejection decision.")
    special_registration_id: Optional[str] = Field(
        None,
        description="CourseRegistration ID created once special exam is approved."
    )
