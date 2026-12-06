"""Course registration service enforcing academic year guards, duplicate checks, retakes, and cancellations."""

from typing import List, Optional
from app.core.constants import RegistrationStatus, StudentStatus
from app.core.exceptions import (
    AcademicRegulationError,
    BusinessRuleViolationError,
    DuplicateEntityError,
    EntityNotFoundError,
)
from app.models.registration import CourseRegistration
from app.repositories.container import RepositoryContainer
from app.services.audit_service import AuditService
from app.services.regulations import get_max_credits_per_semester


class RegistrationService:
    """Manages student course unit registrations, repeats, supplementary sittings, and cancellations."""

    def __init__(self, container: RepositoryContainer):
        self.container = container
        self.audit = AuditService(container)

    def register_course(
        self,
        student_id: str,
        course_unit_id: str,
        academic_year_id: str,
        semester_id: str,
        status: RegistrationStatus = RegistrationStatus.REGISTERED,
        actor: str = "STUDENT",
    ) -> CourseRegistration:
        student = self.container.students.get(student_id)
        if not student:
            raise EntityNotFoundError("Student", student_id)
        if student.student_status != StudentStatus.ACTIVE:
            raise BusinessRuleViolationError(
                f"Student {student.registration_number} cannot register while status is {student.student_status.value}."
            )

        course = self.container.course_units.get(course_unit_id)
        if not course:
            raise EntityNotFoundError("CourseUnit", course_unit_id)

        programme = self.container.programmes.get(student.programme_id)
        if not programme:
            raise EntityNotFoundError("Programme", student.programme_id)

        ay = self.container.academic_years.get(academic_year_id)
        if not ay:
            raise EntityNotFoundError("AcademicYear", academic_year_id)

        sem = self.container.semesters.get(semester_id)
        if not sem:
            raise EntityNotFoundError("Semester", semester_id)
        if sem.academic_year_id != academic_year_id:
            raise BusinessRuleViolationError("Semester does not belong to the specified AcademicYear.")

        # Programme enrolment check
        allow_cross = bool((programme.programme_regulations or {}).get("allow_cross_programme_registration", False))
        if course.programme_id != student.programme_id and not allow_cross:
            raise AcademicRegulationError(
                f"Course {course.course_code} does not belong to student's enrolled programme ({programme.programme_code}).",
                rule_name="CROSS_PROGRAMME_REGISTRATION",
            )

        # Study year guard: student CANNOT register for a higher study year than their current approved study year!
        if course.study_year > student.current_study_year:
            raise AcademicRegulationError(
                f"Student {student.registration_number} is in Year {student.current_study_year} and cannot register for Year {course.study_year} course {course.course_code}. Academic progression to Year {course.study_year} is required first.",
                rule_name="STUDY_YEAR_PROGRESSION_GUARD",
                details={
                    "current_study_year": student.current_study_year,
                    "course_study_year": course.study_year,
                    "course_code": course.course_code,
                },
            )

        # Duplicate active registration in same period check
        existing = self.container.registrations.get_by_student_course_period(
            student_id, course_unit_id, academic_year_id, semester_id
        )
        if existing:
            raise DuplicateEntityError(
                "CourseRegistration",
                "student_course_period",
                f"{student.registration_number} / {course.course_code} / {ay.name} Sem {sem.semester_number}",
            )

        # Semester credit load cap check (for regular/repeated registrations)
        if status in (RegistrationStatus.REGISTERED, RegistrationStatus.APPROVED, RegistrationStatus.REPEATED):
            max_credits = get_max_credits_per_semester(programme)
            period_regs = [
                r for r in self.container.registrations.get_by_student(student_id)
                if r.academic_year_id == academic_year_id
                and r.semester_id == semester_id
                and r.status != RegistrationStatus.CANCELLED
            ]
            current_credits = 0
            for r in period_regs:
                cu = self.container.course_units.get(r.course_unit_id)
                if cu:
                    current_credits += cu.credit_units
            if current_credits + course.credit_units > max_credits:
                raise AcademicRegulationError(
                    f"Registering for {course.course_code} ({course.credit_units} CU) exceeds semester limit of {max_credits} CU (currently {current_credits} CU).",
                    rule_name="MAX_SEMESTER_CREDITS",
                )

        # Calculate attempt number across non-cancelled historical registrations for this course
        prior_attempts = [
            r for r in self.container.registrations.get_by_student(student_id)
            if r.course_unit_id == course_unit_id and r.status != RegistrationStatus.CANCELLED
        ]
        # Special exam counts as first sitting (attempt 1); others increment attempt count
        if status == RegistrationStatus.SPECIAL_EXAM:
            attempt_number = 1
        else:
            attempt_number = len(prior_attempts) + 1
            if attempt_number > 1 and status == RegistrationStatus.REGISTERED:
                status = RegistrationStatus.REPEATED

        reg = CourseRegistration(
            student_id=student_id,
            course_unit_id=course_unit_id,
            academic_year_id=academic_year_id,
            semester_id=semester_id,
            status=status,
            attempt_number=attempt_number,
        )
        saved = self.container.registrations.add(reg)
        self.audit.record(
            "COURSE_REGISTERED",
            "CourseRegistration",
            saved.id,
            f"Registered {student.registration_number} for {course.course_code} ({saved.status.value}, attempt #{saved.attempt_number})",
            actor=actor,
            details={"student_id": student_id, "course_unit_id": course_unit_id, "status": saved.status.value},
        )
        return saved

    def cancel_registration(self, registration_id: str, actor: str = "REGISTRAR") -> CourseRegistration:
        reg = self.container.registrations.get(registration_id)
        if not reg:
            raise EntityNotFoundError("CourseRegistration", registration_id)
        if reg.status == RegistrationStatus.CANCELLED:
            return reg

        existing_result = self.container.results.get_by_registration(registration_id)
        if existing_result and existing_result.result_status.value == "PUBLISHED":
            raise BusinessRuleViolationError("Cannot cancel a course registration that already has a published result.")

        reg.status = RegistrationStatus.CANCELLED
        updated = self.container.registrations.update(reg)
        self.audit.record(
            "REGISTRATION_CANCELLED",
            "CourseRegistration",
            updated.id,
            f"Cancelled course registration {updated.id}",
            actor=actor,
        )
        return updated

    def get_student_registrations(
        self,
        student_id: str,
        academic_year_id: Optional[str] = None,
        semester_id: Optional[str] = None,
        include_cancelled: bool = False,
    ) -> List[CourseRegistration]:
        if not self.container.students.exists(student_id):
            raise EntityNotFoundError("Student", student_id)
        regs = self.container.registrations.get_by_student(student_id)
        if not include_cancelled:
            regs = [r for r in regs if r.status != RegistrationStatus.CANCELLED]
        if academic_year_id:
            regs = [r for r in regs if r.academic_year_id == academic_year_id]
        if semester_id:
            regs = [r for r in regs if r.semester_id == semester_id]
        return regs
