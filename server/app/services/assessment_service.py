"""Assessment recording and weighted mark validation service."""

from datetime import date
from typing import List, Optional
from app.core.constants import AssessmentType, RegistrationStatus
from app.core.exceptions import (
    AcademicRegulationError,
    BusinessRuleViolationError,
    EntityNotFoundError,
)
from app.models.assessment import Assessment
from app.repositories.container import RepositoryContainer
from app.services.audit_service import AuditService


class AssessmentService:
    """Validates and stores continuous assessment and examination marks."""

    def __init__(self, container: RepositoryContainer):
        self.container = container
        self.audit = AuditService(container)

    def record_assessment(
        self,
        course_registration_id: str,
        assessment_type: AssessmentType,
        maximum_marks: float,
        weight: float,
        obtained_marks: float,
        assessment_date: Optional[date] = None,
        actor: str = "LECTURER",
    ) -> Assessment:
        reg = self.container.registrations.get(course_registration_id)
        if not reg:
            raise EntityNotFoundError("CourseRegistration", course_registration_id)
        if reg.status == RegistrationStatus.CANCELLED:
            raise BusinessRuleViolationError("Cannot record assessment marks for a cancelled registration.")

        if obtained_marks < 0 or obtained_marks > maximum_marks:
            raise AcademicRegulationError(
                f"Obtained marks ({obtained_marks}) must be between 0 and maximum marks ({maximum_marks}).",
                rule_name="MARKS_OUT_OF_RANGE",
            )

        existing = self.container.assessments.get_by_registration(course_registration_id)
        current_weight = sum(a.weight for a in existing)
        if round(current_weight + weight, 4) > 100.0:
            raise AcademicRegulationError(
                f"Total assessment weight ({current_weight + weight}%) exceeds 100% (currently {current_weight}%).",
                rule_name="ASSESSMENT_WEIGHT_EXCEEDED",
            )

        assessment = Assessment(
            course_registration_id=course_registration_id,
            assessment_type=assessment_type,
            maximum_marks=maximum_marks,
            weight=weight,
            obtained_marks=obtained_marks,
            assessment_date=assessment_date or date.today(),
        )
        saved = self.container.assessments.add(assessment)
        self.audit.record(
            "ASSESSMENT_RECORDED",
            "Assessment",
            saved.id,
            f"Recorded {saved.assessment_type.value} ({saved.obtained_marks}/{saved.maximum_marks}, weight {saved.weight}%) for registration {course_registration_id}",
            actor=actor,
        )
        return saved

    def get_registration_assessments(self, course_registration_id: str) -> List[Assessment]:
        if not self.container.registrations.exists(course_registration_id):
            raise EntityNotFoundError("CourseRegistration", course_registration_id)
        return self.container.assessments.get_by_registration(course_registration_id)

    def compute_weighted_total(self, course_registration_id: str) -> float:
        assessments = self.get_registration_assessments(course_registration_id)
        if not assessments:
            raise BusinessRuleViolationError("No assessments recorded for this course registration.")
        total = sum(a.weighted_contribution for a in assessments)
        return round(min(total, 100.0), 2)
