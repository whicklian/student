"""Pydantic request schemas for Academic Progression and Graduation Audits."""

from typing import Optional
from pydantic import BaseModel, Field


class ProgressionEvaluateRequest(BaseModel):
    academic_year_id: str
    semester_id: str
    advance_study_year: bool = Field(
        default=True,
        description="If True and student passes all progression rules, advances student's current_study_year."
    )
    actor: str = Field(default="SENATE_ENGINE")


class GraduationCohortAuditRequest(BaseModel):
    programme_id: Optional[str] = None
    graduating_year: Optional[int] = None
