"""Pydantic request schemas for Student management."""

from datetime import date
from typing import Optional
from pydantic import BaseModel, EmailStr, Field
from app.core.constants import Gender, StudentStatus


class StudentCreate(BaseModel):
    registration_number: str = Field(..., min_length=3, max_length=50)
    first_name: str = Field(..., min_length=1)
    middle_name: Optional[str] = None
    last_name: str = Field(..., min_length=1)
    gender: Gender
    date_of_birth: date
    email: EmailStr
    phone_number: Optional[str] = None
    admission_date: date
    admission_year: int = Field(..., ge=1900, le=2100)
    programme_id: str
    current_study_year: int = Field(default=1, ge=1, le=7)


class StudentUpdate(BaseModel):
    first_name: Optional[str] = None
    middle_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone_number: Optional[str] = None
    student_status: Optional[StudentStatus] = None


class AdministrativeHoldRequest(BaseModel):
    hold_reason: str = Field(..., min_length=3, description="Reason for hold, e.g. 'Library Unreturned Books'.")
    actor: str = Field(default="REGISTRAR")
