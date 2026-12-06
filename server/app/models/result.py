"""Result domain model representing finalized course unit marks, letter grades, and grade points."""

from datetime import datetime
from typing import Optional
from pydantic import Field
from app.core.constants import ExamSittingType, ResultStatus
from app.models.base import BaseEntity


class Result(BaseEntity):
    """Represents the compiled, graded result for a course registration."""
    course_registration_id: str = Field(..., description="Foreign key reference to CourseRegistration.")
    total_marks: float = Field(..., ge=0.0, le=100.0, description="Official percentage marks (after any supplementary cap).")
    raw_marks: Optional[float] = Field(None, ge=0.0, le=100.0, description="Uncapped raw percentage marks before policy adjustments.")
    is_capped: bool = Field(default=False, description="True if mark was capped (e.g., supplementary exam capped at pass mark).")
    sitting_type: ExamSittingType = Field(default=ExamSittingType.REGULAR, description="Type of exam sitting.")
    grade: str = Field(..., min_length=1, max_length=5, description="Letter grade (e.g. A, B+, B, C, D, F).")
    grade_points: float = Field(..., ge=0.0, le=5.0, description="Grade point value (e.g., 5.0, 4.0, 0.0).")
    result_status: ResultStatus = Field(default=ResultStatus.DRAFT, description="Approval and publication status.")
    publication_date: Optional[datetime] = Field(None, description="Timestamp when result was officially published.")
    attempt_number: int = Field(default=1, ge=1, description="Attempt sequence number.")
    is_pass: bool = Field(default=True, description="Indicates whether minimum passing standard was met.")
    remarks: Optional[str] = Field(None, description="Examiner or senate remarks (e.g. SUPP PASS, SPECIAL EXAM).")
