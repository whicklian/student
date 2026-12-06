"""Examination result compilation, supplementary capping, special exam grading, and publication service."""

from datetime import datetime, timezone
from typing import List, Optional
from app.core.constants import (
    ExamSittingType,
    RegistrationStatus,
    ResultStatus,
    SpecialExamStatus,
)
from app.core.exceptions import (
    BusinessRuleViolationError,
    DuplicateEntityError,
    EntityNotFoundError,
)
from app.models.result import Result
from app.repositories.container import RepositoryContainer
from app.services.assessment_service import AssessmentService
from app.services.audit_service import AuditService
from app.services.regulations import (
    get_pass_mark,
    get_supplementary_cap_mark,
    resolve_grade,
)


class ResultService:
    """Compiles assessments into official course results, applies exam sitting policies, and manages publication."""

    def __init__(self, container: RepositoryContainer):
        self.container = container
        self.assessments = AssessmentService(container)
        self.audit = AuditService(container)

    def compile_or_create_result(
        self,
        course_registration_id: str,
        total_marks: Optional[float] = None,
        remarks: Optional[str] = None,
        actor: str = "LECTURER",
    ) -> Result:
        reg = self.container.registrations.get(course_registration_id)
        if not reg:
            raise EntityNotFoundError("CourseRegistration", course_registration_id)
        if reg.status == RegistrationStatus.CANCELLED:
            raise BusinessRuleViolationError("Cannot create a result for a cancelled course registration.")

        existing = self.container.results.get_by_registration(course_registration_id)
        if existing:
            raise DuplicateEntityError("Result", "course_registration_id", course_registration_id)

        student = self.container.students.get(reg.student_id)
        if not student:
            raise EntityNotFoundError("Student", reg.student_id)
        programme = self.container.programmes.get(student.programme_id)
        if not programme:
            raise EntityNotFoundError("Programme", student.programme_id)

        if total_marks is None:
            raw_marks = self.assessments.compute_weighted_total(course_registration_id)
        else:
            if total_marks < 0.0 or total_marks > 100.0:
                raise BusinessRuleViolationError("Total marks must be between 0 and 100.")
            raw_marks = round(float(total_marks), 2)

        # Determine exam sitting type from registration status
        if reg.status == RegistrationStatus.SUPPLEMENTARY:
            sitting_type = ExamSittingType.SUPPLEMENTARY
        elif reg.status == RegistrationStatus.SPECIAL_EXAM:
            sitting_type = ExamSittingType.SPECIAL
        elif reg.status == RegistrationStatus.REPEATED:
            sitting_type = ExamSittingType.RETAKE
        else:
            sitting_type = ExamSittingType.REGULAR

        pass_mark = get_pass_mark(programme)
        official_marks = raw_marks
        is_capped = False
        auto_remark = remarks

        # Policy: Supplementary exams that pass are capped at the programme's supplementary cap mark (usually pass mark).
        # Special exams are NEVER capped — they are graded as a full first sitting!
        if sitting_type == ExamSittingType.SUPPLEMENTARY:
            cap = get_supplementary_cap_mark(programme)
            if raw_marks >= pass_mark and raw_marks > cap:
                official_marks = cap
                is_capped = True
                auto_remark = remarks or f"SUPPLEMENTARY PASS (Raw {raw_marks}% capped at {cap}%)"
            elif raw_marks >= pass_mark:
                auto_remark = remarks or "SUPPLEMENTARY PASS"
            else:
                auto_remark = remarks or "SUPPLEMENTARY FAIL"
        elif sitting_type == ExamSittingType.SPECIAL:
            auto_remark = remarks or "SPECIAL EXAM (First Sitting - Uncapped)"

        grade, grade_points, is_pass = resolve_grade(programme, official_marks)

        result = Result(
            course_registration_id=course_registration_id,
            total_marks=official_marks,
            raw_marks=raw_marks,
            is_capped=is_capped,
            sitting_type=sitting_type,
            grade=grade,
            grade_points=grade_points,
            result_status=ResultStatus.DRAFT,
            attempt_number=reg.attempt_number,
            is_pass=is_pass,
            remarks=auto_remark,
        )
        saved = self.container.results.add(result)
        self.audit.record(
            "RESULT_CREATED",
            "Result",
            saved.id,
            f"Compiled {sitting_type.value} result for registration {course_registration_id}: {saved.total_marks}% ({saved.grade})",
            actor=actor,
            details={"raw_marks": raw_marks, "official_marks": official_marks, "is_capped": is_capped, "is_pass": is_pass},
        )
        return saved

    def publish_result(self, result_id: str, actor: str = "REGISTRAR") -> Result:
        result = self.container.results.get(result_id)
        if not result:
            raise EntityNotFoundError("Result", result_id)
        if result.result_status == ResultStatus.PUBLISHED:
            return result

        result.result_status = ResultStatus.PUBLISHED
        result.publication_date = datetime.now(timezone.utc)
        updated = self.container.results.update(result)

        # If this result belongs to an approved Special Exam registration, mark the SpecialExamApplication COMPLETED
        for app_rec in self.container.special_exams.list(limit=10_000):
            if app_rec.special_registration_id == result.course_registration_id and app_rec.status == SpecialExamStatus.APPROVED:
                app_rec.status = SpecialExamStatus.COMPLETED
                self.container.special_exams.update(app_rec)

        self.audit.record(
            "RESULT_PUBLISHED",
            "Result",
            updated.id,
            f"Published {updated.sitting_type.value} result {updated.id}: {updated.total_marks}% ({updated.grade})",
            actor=actor,
            details={"course_registration_id": updated.course_registration_id, "is_pass": updated.is_pass},
        )
        return updated

    def get_result(self, result_id: str) -> Result:
        res = self.container.results.get(result_id)
        if not res:
            raise EntityNotFoundError("Result", result_id)
        return res

    def get_student_results(self, student_id: str, published_only: bool = True) -> List[Result]:
        if not self.container.students.exists(student_id):
            raise EntityNotFoundError("Student", student_id)
        regs = [
            r for r in self.container.registrations.get_by_student(student_id)
            if r.status != RegistrationStatus.CANCELLED
        ]
        results: List[Result] = []
        for reg in regs:
            res = self.container.results.get_by_registration(reg.id)
            if res and (not published_only or res.result_status == ResultStatus.PUBLISHED):
                results.append(res)
        return results
