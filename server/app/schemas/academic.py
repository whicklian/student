"""Pydantic request schemas for Academic Calendar, Course Units, Registrations, Exams, Assessments, and Results."""

from datetime import date
from typing import Optional
from pydantic import BaseModel, Field
from app.core.constants import (
    AcademicPeriodStatus,
    AssessmentType,
    RegistrationStatus,
)


class AcademicYearCreate(BaseModel):
    name: str = Field(..., min_length=4, description="e.g. '2025/2026'")
    start_date: date
    end_date: date
    status: AcademicPeriodStatus = Field(default=AcademicPeriodStatus.ACTIVE)


class SemesterCreate(BaseModel):
    academic_year_id: str
    semester_number: int = Field(..., ge=1, le=4)
    start_date: date
    end_date: date
    status: AcademicPeriodStatus = Field(default=AcademicPeriodStatus.ACTIVE)


class CourseUnitCreate(BaseModel):
    course_code: str = Field(..., min_length=2, max_length=20)
    course_name: str = Field(..., min_length=2)
    credit_units: int = Field(..., ge=1, le=30)
    programme_id: str
    study_year: int = Field(..., ge=1, le=7)
    semester_designation: int = Field(..., ge=1, le=4)
    is_core: bool = Field(default=True)
    description: Optional[str] = None


class CourseRegistrationCreate(BaseModel):
    student_id: str
    course_unit_id: str
    academic_year_id: str
    semester_id: str
    status: RegistrationStatus = Field(default=RegistrationStatus.REGISTERED)


class SpecialExamApplyRequest(BaseModel):
    student_id: str
    course_registration_id: str
    reason: str = Field(..., min_length=5, description="Documented reason (medical, bereavement, official duty).")
    supporting_document_ref: Optional[str] = None


class SpecialExamReviewRequest(BaseModel):
    approve: bool
    reviewed_by: str = Field(default="DEAN")
    review_notes: Optional[str] = None
    target_academic_year_id: Optional[str] = None
    target_semester_id: Optional[str] = None


class SupplementaryExamRegisterRequest(BaseModel):
    student_id: str
    course_unit_id: str
    academic_year_id: str
    semester_id: str


class AssessmentCreate(BaseModel):
    course_registration_id: str
    assessment_type: AssessmentType
    maximum_marks: float = Field(..., gt=0, le=100.0)
    weight: float = Field(..., gt=0, le=100.0)
    obtained_marks: float = Field(..., ge=0.0)
    assessment_date: Optional[date] = None


class ResultCreate(BaseModel):
    course_registration_id: str
    total_marks: Optional[float] = Field(
        None,
        ge=0.0,
        le=100.0,
        description="Optional direct total marks; if omitted, automatically compiled from recorded assessments."
    )
    remarks: Optional[str] = None
