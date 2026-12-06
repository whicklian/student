"""Academic calculation engine: SWA, CWA, GPA/CGPA, credit accumulation, and repeat-attempt resolution.
Only PUBLISHED results from non-cancelled registrations contribute to official calculations.
"""

from typing import Any, Dict, List, Optional, Tuple
from app.core.constants import RegistrationStatus, RepeatAttemptPolicy, ResultStatus
from app.core.exceptions import EntityNotFoundError
from app.models.course_unit import CourseUnit
from app.models.programme import Programme
from app.models.registration import CourseRegistration
from app.models.result import Result
from app.repositories.container import RepositoryContainer
from app.services.regulations import get_repeat_attempt_policy


class AcademicCalculationService:
    """Computes Semester Weighted Average (SWA), Cumulative Weighted Average (CWA), and credit tallies."""

    def __init__(self, container: RepositoryContainer):
        self.container = container

    def _get_published_attempts_by_course(
        self,
        student_id: str,
        academic_year_id: Optional[str] = None,
        semester_id: Optional[str] = None,
    ) -> Dict[str, List[Tuple[CourseRegistration, Result, CourseUnit]]]:
        """Group all published, non-cancelled registration+result pairs by course_unit_id."""
        regs = [
            r for r in self.container.registrations.get_by_student(student_id)
            if r.status != RegistrationStatus.CANCELLED
        ]
        if academic_year_id:
            regs = [r for r in regs if r.academic_year_id == academic_year_id]
        if semester_id:
            regs = [r for r in regs if r.semester_id == semester_id]

        grouped: Dict[str, List[Tuple[CourseRegistration, Result, CourseUnit]]] = {}
        for reg in regs:
            res = self.container.results.get_by_registration(reg.id)
            if not res or res.result_status != ResultStatus.PUBLISHED:
                continue
            cu = self.container.course_units.get(reg.course_unit_id)
            if not cu:
                continue
            grouped.setdefault(reg.course_unit_id, []).append((reg, res, cu))
        return grouped

    def _select_official_attempt(
        self,
        attempts: List[Tuple[CourseRegistration, Result, CourseUnit]],
        policy: RepeatAttemptPolicy,
    ) -> Tuple[CourseRegistration, Result, CourseUnit]:
        """Select the official attempt for a course unit according to the programme's repeat policy."""
        if len(attempts) == 1:
            return attempts[0]

        if policy == RepeatAttemptPolicy.HIGHEST_MARK:
            return max(attempts, key=lambda item: (item[1].total_marks, item[0].attempt_number))

        # LATEST_ATTEMPT and CAPPED_SUPPLEMENTARY both take the latest published attempt
        # (supplementary capping is already applied at result compilation time)
        return sorted(
            attempts,
            key=lambda item: (
                item[0].attempt_number,
                item[1].publication_date.timestamp() if item[1].publication_date else 0.0,
            ),
        )[-1]

    def calculate_semester_average(
        self,
        student_id: str,
        academic_year_id: str,
        semester_id: str,
    ) -> Dict[str, Any]:
        """Calculate Semester Weighted Average (SWA) and credit breakdown for a specific period."""
        student = self.container.students.get(student_id)
        if not student:
            raise EntityNotFoundError("Student", student_id)
        programme = self.container.programmes.get(student.programme_id)
        if not programme:
            raise EntityNotFoundError("Programme", student.programme_id)

        policy = get_repeat_attempt_policy(programme)
        grouped = self._get_published_attempts_by_course(student_id, academic_year_id, semester_id)

        weighted_mark_sum = 0.0
        weighted_gp_sum = 0.0
        attempted_credits = 0
        passed_credits = 0
        failed_course_ids: List[str] = []
        courses_breakdown: List[Dict[str, Any]] = []

        for course_id, attempts in grouped.items():
            reg, res, cu = self._select_official_attempt(attempts, policy)
            attempted_credits += cu.credit_units
            weighted_mark_sum += res.total_marks * cu.credit_units
            weighted_gp_sum += res.grade_points * cu.credit_units
            if res.is_pass:
                passed_credits += cu.credit_units
            else:
                failed_course_ids.append(course_id)

            courses_breakdown.append({
                "course_unit_id": cu.id,
                "course_code": cu.course_code,
                "course_name": cu.course_name,
                "credit_units": cu.credit_units,
                "marks": res.total_marks,
                "raw_marks": res.raw_marks,
                "is_capped": res.is_capped,
                "sitting_type": res.sitting_type.value,
                "grade": res.grade,
                "grade_points": res.grade_points,
                "is_pass": res.is_pass,
                "attempt_number": reg.attempt_number,
            })

        swa = round(weighted_mark_sum / attempted_credits, 2) if attempted_credits > 0 else 0.0
        gpa = round(weighted_gp_sum / attempted_credits, 2) if attempted_credits > 0 else 0.0

        return {
            "student_id": student_id,
            "academic_year_id": academic_year_id,
            "semester_id": semester_id,
            "swa": swa,
            "gpa": gpa,
            "attempted_credit_units": attempted_credits,
            "passed_credit_units": passed_credits,
            "failed_credit_units": attempted_credits - passed_credits,
            "failed_course_unit_ids": failed_course_ids,
            "courses_evaluated": len(courses_breakdown),
            "courses": courses_breakdown,
        }

    def calculate_cumulative_average(self, student_id: str) -> Dict[str, Any]:
        """Calculate Cumulative Weighted Average (CWA), CGPA, completed & outstanding credit units."""
        student = self.container.students.get(student_id)
        if not student:
            raise EntityNotFoundError("Student", student_id)
        programme: Optional[Programme] = self.container.programmes.get(student.programme_id)
        if not programme:
            raise EntityNotFoundError("Programme", student.programme_id)

        policy = get_repeat_attempt_policy(programme)
        grouped = self._get_published_attempts_by_course(student_id)

        weighted_mark_sum = 0.0
        weighted_gp_sum = 0.0
        attempted_credits = 0
        completed_credits = 0
        failed_course_ids: List[str] = []
        passed_course_ids: List[str] = []
        courses_summary: List[Dict[str, Any]] = []

        for course_id, attempts in grouped.items():
            reg, res, cu = self._select_official_attempt(attempts, policy)
            attempted_credits += cu.credit_units
            weighted_mark_sum += res.total_marks * cu.credit_units
            weighted_gp_sum += res.grade_points * cu.credit_units
            if res.is_pass:
                completed_credits += cu.credit_units
                passed_course_ids.append(course_id)
            else:
                failed_course_ids.append(course_id)

            courses_summary.append({
                "course_unit_id": cu.id,
                "course_code": cu.course_code,
                "course_name": cu.course_name,
                "study_year": cu.study_year,
                "semester_designation": cu.semester_designation,
                "credit_units": cu.credit_units,
                "marks": res.total_marks,
                "raw_marks": res.raw_marks,
                "is_capped": res.is_capped,
                "sitting_type": res.sitting_type.value,
                "grade": res.grade,
                "grade_points": res.grade_points,
                "is_pass": res.is_pass,
                "attempt_number": reg.attempt_number,
            })

        cwa = round(weighted_mark_sum / attempted_credits, 2) if attempted_credits > 0 else 0.0
        cgpa = round(weighted_gp_sum / attempted_credits, 2) if attempted_credits > 0 else 0.0
        outstanding_credits = max(programme.required_credit_units - completed_credits, 0)

        return {
            "student_id": student_id,
            "programme_id": programme.id,
            "programme_code": programme.programme_code,
            "cwa": cwa,
            "cgpa": cgpa,
            "repeat_policy_applied": policy.value,
            "attempted_credit_units": attempted_credits,
            "completed_credit_units": completed_credits,
            "required_credit_units": programme.required_credit_units,
            "outstanding_credit_units": outstanding_credits,
            "passed_course_unit_ids": passed_course_ids,
            "failed_course_unit_ids": failed_course_ids,
            "courses": courses_summary,
        }
