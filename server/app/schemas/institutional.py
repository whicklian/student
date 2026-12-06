"""Pydantic request schemas for Institutional hierarchy: Institutions, Schools/Faculties, Departments, Programmes."""

from typing import Any, Dict, Optional
from pydantic import BaseModel, Field
from app.core.constants import AcademicUnitType, AwardType


class InstitutionCreate(BaseModel):
    institution_code: str = Field(..., min_length=2, max_length=20)
    institution_name: str = Field(..., min_length=2)
    motto: Optional[str] = None
    address: Optional[str] = None
    email: Optional[str] = None
    website: Optional[str] = None


class FacultyCreate(BaseModel):
    faculty_code: str = Field(..., min_length=2, max_length=20, description="Unique school/faculty code.")
    faculty_name: str = Field(..., min_length=2, description="Full school/faculty name.")
    institution_id: Optional[str] = Field(None, description="Parent Institution ID.")
    unit_type: AcademicUnitType = Field(default=AcademicUnitType.SCHOOL)
    dean_name: Optional[str] = None
    description: Optional[str] = None


class DepartmentCreate(BaseModel):
    department_code: str = Field(..., min_length=2, max_length=20)
    department_name: str = Field(..., min_length=2)
    faculty_id: str = Field(..., description="Parent School/Faculty ID.")
    description: Optional[str] = None


class ProgrammeCreate(BaseModel):
    programme_code: str = Field(..., min_length=2, max_length=20)
    programme_name: str = Field(..., min_length=2)
    department_id: str = Field(..., description="Host Department ID.")
    award_type: AwardType = Field(default=AwardType.BACHELORS)
    study_duration: int = Field(..., ge=1, le=7)
    required_credit_units: int = Field(..., ge=1)
    programme_regulations: Dict[str, Any] = Field(default_factory=dict)


class ProgrammeRegulationsUpdate(BaseModel):
    programme_regulations: Dict[str, Any] = Field(..., description="Configurable rules to merge into programme regulations.")
