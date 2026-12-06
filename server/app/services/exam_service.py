"""Special Examinations and Supplementary Examinations management service."""

from datetime import datetime, timezone
from typing import Dict, List, Optional
from app.core.constants import RegistrationStatus, ResultStatus, SpecialExamStatus
from app.core.exceptions import (
    AcademicRegulationError,
    BusinessRuleViolationError,
    DuplicateEntityError,
    EntityNotFoundError,
)
from app.models.exam import SpecialExamApplication
from app.models.registration import CourseRegistration
from app.repositories.container import RepositoryContainer
from app.services.audit_service import AuditService


class ExamService:
    """Handles Special Exam applications/approvals and Supplementary Exam eligibility/registration."""

    def __init__(self, container: RepositoryContainer):
        self.container = container
        self.audit = AuditService(container)

    # ---- Special Examinations ----

    def apply_special_exam(
        self,
        student_id: str,
        course_registration_id: str,
        reason: str,
        supporting_document_ref: Optional[str] = None,
    ) -> SpecialExamApplication:
        student = self.container.students.get(student_id)
        if not student:
            raise EntityNotFoundError("Student", student_id)

        reg = self.container.registrations.get(course_registration_id)
        if not reg:
            raise EntityNotFoundError("CourseRegistration", course_registration_id)
        if reg.student_id != student_id:
            raise BusinessRuleViolationError("Course registration does not belong to the specified student.")
        if reg.status == RegistrationStatus.CANCELLED:
            raise BusinessRuleViolationError("Cannot apply for a special exam on a cancelled registration.")

        existing_app = self.container.special_exams.get_by_registration(course_registration_id)
        if existing_app and existing_app.status in (SpecialExamStatus.APPLIED, SpecialExamStatus.APPROVED):
            raise DuplicateEntityError("SpecialExamApplication", "course_registration_id", course_registration_id)

        # Cannot apply for special exam if a passing published result already exists for this registration
        existing_result = self.container.results.get_by_registration(course_registration_id)
        if existing_result and existing_result.result_status == ResultStatus.PUBLISHED and existing_result.is_pass:
            raise AcademicRegulationError(
                "Student already has a passing published result for this course registration.",
                rule_name="SPECIAL_EXAM_ALREADY_PASSED",
            )

        app_record = SpecialExamApplication(
            student_id=student_id,
            course_registration_id=course_registration_id,
            course_unit_id=reg.course_unit_id,
            academic_year_id=reg.academic_year_id,
            semester_id=reg.semester_id,
            reason=reason.strip(),
            supporting_document_ref=supporting_document_ref,
            status=SpecialExamStatus.APPLIED,
        )
        saved = self.container.special_exams.add(app_record)
        self.audit.record(
            "SPECIAL_EXAM_APPLIED",
            "SpecialExamApplication",
            saved.id,
            f"Student {student.registration_number} applied for Special Exam on registration {course_registration_id}",
            actor="STUDENT",
            details={"reason": saved.reason},
        )
        return saved

    def review_special_exam(
        self,
        application_id: str,
        approve: bool,
        reviewed_by: str,
        review_notes: Optional[str] = None,
        target_academic_year_id: Optional[str] = None,
        target_semester_id: Optional[str] = None,
    ) -> SpecialExamApplication:
        application = self.container.special_exams.get(application_id)
        if not application:
            raise EntityNotFoundError("SpecialExamApplication", application_id)
        if application.status != SpecialExamStatus.APPLIED:
            raise BusinessRuleViolationError(f"Application is already in status {application.status.value}.")

        application.reviewed_by = reviewed_by
        application.review_notes = review_notes
        application.decision_date = datetime.now(timezone.utc)

        if approve:
            application.status = SpecialExamStatus.APPROVED
            # Create the Special Exam CourseRegistration (treated as first sitting, uncapped)
            ay_id = target_academic_year_id or application.academic_year_id
            sem_id = target_semester_id or application.semester_id
            special_reg = CourseRegistration(
                student_id=application.student_id,
                course_unit_id=application.course_unit_id,
                academic_year_id=ay_id,
                semester_id=sem_id,
                status=RegistrationStatus.SPECIAL_EXAM,
                attempt_number=1,
            )
            saved_reg = self.container.registrations.add(special_reg)
            application.special_registration_id = saved_reg.id
        else:
            application.status = SpecialExamStatus.REJECTED

        updated = self.container.special_exams.update(application)
        self.audit.record(
            "SPECIAL_EXAM_APPROVED" if approve else "SPECIAL_EXAM_REJECTED",
            "SpecialExamApplication",
            updated.id,
            f"Special exam application {updated.id} {'APPROVED' if approve else 'REJECTED'} by {reviewed_by}",
            actor=reviewed_by,
            details={"special_registration_id": updated.special_registration_id},
        )
        return updated

    def list_special_exams(self, student_id: Optional[str] = None) -> List[SpecialExamApplication]:
        if student_id:
            return self.container.special_exams.get_by_student(student_id)
        return self.container.special_exams.list(limit=1000)

    # ---- Supplementary Examinations ----

    def get_supplementary_eligible_units(self, student_id: str) -> List[Dict]:
        """List all course units the student has failed in published results and has not yet passed."""
        student = self.container.students.get(student_id)
        if not student:
            raise EntityNotFoundError("Student", student_id)

        regs = [
            r for r in self.container.registrations.get_by_student(student_id)
            if r.status != RegistrationStatus.CANCELLED
        ]
        by_course: Dict[str, List[tuple]] = {}
        for r in regs:
            res = self.container.results.get_by_registration(r.id)
            if res and res.result_status == ResultStatus.PUBLISHED:
                by_course.setdefault(r.course_unit_id, []).append((r, res))

        eligible = []
        for course_unit_id, pairs in by_course.items():
            # If any published attempt passed, not eligible for supplementary
            if any(res.is_pass for _, res in pairs):
                continue
            latest_reg, latest_res = sorted(pairs, key=lambda p: p[0].attempt_number)[-1]
            course = self.container.course_units.get(course_unit_id)
            eligible.append({
                "course_unit_id": course_unit_id,
                "course_code": course.course_code if course else "UNKNOWN",
                "course_name": course.course_name if course else "UNKNOWN",
                "failed_registration_id": latest_reg.id,
                "last_marks": latest_res.total_marks,
                "last_grade": latest_res.grade,
                "attempts_used": len(pairs),
            })
        return eligible

    def register_supplementary_exam(
        self,
        student_id: str,
        course_unit_id: str,
        academic_year_id: str,
        semester_id: str,
        actor: str = "REGISTRAR",
    ) -> CourseRegistration:
        """Register a student for a Supplementary Examination for a previously failed course unit."""
        student = self.container.students.get(student_id)
        if not student:
            raise EntityNotFoundError("Student", student_id)
        if not self.container.academic_years.exists(academic_year_id):
            raise EntityNotFoundError("AcademicYear", academic_year_id)
        if not self.container.semesters.exists(semester_id):
            raise EntityNotFoundError("Semester", semester_id)

        eligible = self.get_supplementary_eligible_units(student_id)
        match = next((e for e in eligible if e["course_unit_id"] == course_unit_id), None)
        if not match:
            raise AcademicRegulationError(
                "Student is not eligible for a supplementary exam in this course unit (must have a published failing result and no passing attempt).",
                rule_name="SUPPLEMENTARY_INELIGIBLE",
            )

        # Count all prior non-cancelled attempts for this course
        prior = [
            r for r in self.container.registrations.get_by_student(student_id)
            if r.course_unit_id == course_unit_id and r.status != RegistrationStatus.CANCELLED
        ]
        supp_reg = CourseRegistration(
            student_id=student_id,
            course_unit_id=course_unit_id,
            academic_year_id=academic_year_id,
            semester_id=semester_id,
            status=RegistrationStatus.SUPPLEMENTARY,
            attempt_number=len(prior) + 1,
        )
        saved = self.container.registrations.add(supp_reg)
        self.audit.record(
            "SUPPLEMENTARY_EXAM_REGISTERED",
            "CourseRegistration",
            saved.id,
            f"Registered {student.registration_number} for Supplementary Exam in {match['course_code']} (attempt #{saved.attempt_number})",
            actor=actor,
            details={"course_unit_id": course_unit_id, "attempt_number": saved.attempt_number},
        )
        return saved
