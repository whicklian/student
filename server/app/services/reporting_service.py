"""Reporting and Analytics Service for Academic, Financial, Progression, and Graduation insights."""

from decimal import Decimal
from typing import Any, Dict, List, Optional
from app.core.constants import RegistrationStatus, ResultStatus, StudentStatus
from app.core.exceptions import EntityNotFoundError
from app.repositories.container import RepositoryContainer
from app.services.academic_calculation_service import AcademicCalculationService
from app.services.classification_service import ClassificationService
from app.services.finance_service import FinanceService
from app.services.graduation_service import GraduationService
from app.services.progression_service import ProgressionService


class ReportingService:
    """Generates official transcripts, academic analytics, financial reports, and graduation lists."""

    def __init__(self, container: RepositoryContainer):
        self.container = container
        self.calculations = AcademicCalculationService(container)
        self.classification = ClassificationService(container)
        self.progression = ProgressionService(container)
        self.finance = FinanceService(container)
        self.graduation = GraduationService(container)

    def get_student_transcript(self, student_id: str) -> Dict[str, Any]:
        student = self.container.students.get(student_id)
        if not student:
            raise EntityNotFoundError("Student", student_id)
        programme = self.container.programmes.get(student.programme_id)
        dept = self.container.departments.get(programme.department_id) if programme else None
        faculty = self.container.faculties.get(dept.faculty_id) if dept else None

        cum = self.calculations.calculate_cumulative_average(student_id)
        class_info = self.classification.evaluate_classification(student_id)
        prog_history = self.progression.get_progression_history(student_id)

        # Group published results by academic year and semester
        regs = [
            r for r in self.container.registrations.get_by_student(student_id)
            if r.status != RegistrationStatus.CANCELLED
        ]
        periods: Dict[str, Dict[str, Any]] = {}
        for r in regs:
            res = self.container.results.get_by_registration(r.id)
            if not res or res.result_status != ResultStatus.PUBLISHED:
                continue
            ay = self.container.academic_years.get(r.academic_year_id)
            sem = self.container.semesters.get(r.semester_id)
            cu = self.container.course_units.get(r.course_unit_id)
            key = f"{r.academic_year_id}:{r.semester_id}"
            if key not in periods:
                sem_calc = self.calculations.calculate_semester_average(student_id, r.academic_year_id, r.semester_id)
                periods[key] = {
                    "academic_year": ay.name if ay else r.academic_year_id,
                    "semester": sem.semester_number if sem else r.semester_id,
                    "swa": sem_calc["swa"],
                    "gpa": sem_calc["gpa"],
                    "attempted_credits": sem_calc["attempted_credit_units"],
                    "passed_credits": sem_calc["passed_credit_units"],
                    "courses": [],
                }
            periods[key]["courses"].append({
                "course_code": cu.course_code if cu else "UNKNOWN",
                "course_name": cu.course_name if cu else "UNKNOWN",
                "credit_units": cu.credit_units if cu else 0,
                "marks": res.total_marks,
                "raw_marks": res.raw_marks,
                "is_capped": res.is_capped,
                "sitting_type": res.sitting_type.value,
                "grade": res.grade,
                "grade_points": res.grade_points,
                "is_pass": res.is_pass,
                "remarks": res.remarks,
            })

        return {
            "student": {
                "id": student.id,
                "registration_number": student.registration_number,
                "full_name": student.full_name,
                "status": student.student_status.value,
                "current_study_year": student.current_study_year,
                "admission_year": student.admission_year,
            },
            "institution_hierarchy": {
                "school_or_faculty": faculty.faculty_name if faculty else None,
                "department": dept.department_name if dept else None,
                "programme": programme.programme_name if programme else None,
                "award_type": programme.award_type.value if programme else None,
            },
            "cumulative_summary": {
                "cwa": cum["cwa"],
                "cgpa": cum["cgpa"],
                "completed_credit_units": cum["completed_credit_units"],
                "required_credit_units": cum["required_credit_units"],
                "outstanding_credit_units": cum["outstanding_credit_units"],
                "degree_classification": class_info["classification"],
                "is_final_classification": class_info["is_final"],
            },
            "academic_periods": list(periods.values()),
            "progression_history": [
                {
                    "study_year": p.study_year,
                    "outcome": p.outcome.value,
                    "swa": p.swa,
                    "cwa": p.cwa,
                    "reason": p.decision_reason,
                    "decision_date": p.decision_date.isoformat(),
                }
                for p in prog_history
            ],
        }

    def get_academic_performance_report(
        self,
        programme_id: Optional[str] = None,
        status: Optional[StudentStatus] = None,
    ) -> Dict[str, Any]:
        filters = {}
        if programme_id:
            filters["programme_id"] = programme_id
        if status:
            filters["student_status"] = status
        students = self.container.students.list(filter_by=filters or None, limit=10_000)

        student_summaries = []
        total_passes = 0
        total_fails = 0
        for s in students:
            cum = self.calculations.calculate_cumulative_average(s.id)
            total_passes += len(cum["passed_course_unit_ids"])
            total_fails += len(cum["failed_course_unit_ids"])
            student_summaries.append({
                "student_id": s.id,
                "registration_number": s.registration_number,
                "full_name": s.full_name,
                "study_year": s.current_study_year,
                "status": s.student_status.value,
                "cwa": cum["cwa"],
                "completed_credits": cum["completed_credit_units"],
                "failed_units_count": len(cum["failed_course_unit_ids"]),
            })

        total_results = total_passes + total_fails
        pass_rate = round((total_passes / total_results) * 100.0, 2) if total_results > 0 else 0.0

        return {
            "total_students": len(students),
            "overall_pass_rate_percent": pass_rate,
            "total_passed_units": total_passes,
            "total_failed_units": total_fails,
            "students": student_summaries,
        }

    def get_financial_report(self, programme_id: Optional[str] = None) -> Dict[str, Any]:
        students = (
            self.container.students.get_by_programme(programme_id)
            if programme_id
            else self.container.students.list(limit=10_000)
        )
        total_billed = Decimal("0.00")
        total_collected = Decimal("0.00")
        total_outstanding = Decimal("0.00")
        cleared_students = []
        uncleared_students = []

        for s in students:
            fc = self.finance.evaluate_financial_clearance(s.id)
            total_billed += fc["total_billed"]
            total_collected += fc["total_paid"]
            total_outstanding += fc["outstanding_balance"]
            entry = {
                "student_id": s.id,
                "registration_number": s.registration_number,
                "full_name": s.full_name,
                "total_billed": str(fc["total_billed"]),
                "total_paid": str(fc["total_paid"]),
                "outstanding_balance": str(fc["outstanding_balance"]),
                "is_cleared": fc["is_financially_cleared"],
            }
            if fc["is_financially_cleared"]:
                cleared_students.append(entry)
            else:
                uncleared_students.append(entry)

        return {
            "total_students": len(students),
            "total_billed": str(total_billed),
            "total_collected": str(total_collected),
            "total_outstanding": str(total_outstanding),
            "cleared_count": len(cleared_students),
            "uncleared_count": len(uncleared_students),
            "cleared_students": cleared_students,
            "uncleared_students": uncleared_students,
        }

    def get_progression_report(self, programme_id: Optional[str] = None) -> Dict[str, Any]:
        students = (
            self.container.students.get_by_programme(programme_id)
            if programme_id
            else self.container.students.list(limit=10_000)
        )
        outcome_counts: Dict[str, int] = {}
        latest_decisions = []
        for s in students:
            latest = self.container.progressions.get_latest_by_student(s.id)
            if latest:
                key = latest.outcome.value
                outcome_counts[key] = outcome_counts.get(key, 0) + 1
                latest_decisions.append({
                    "student_id": s.id,
                    "registration_number": s.registration_number,
                    "current_study_year": s.current_study_year,
                    "outcome": key,
                    "reason": latest.decision_reason,
                })
        return {
            "total_evaluated_students": len(latest_decisions),
            "outcome_distribution": outcome_counts,
            "decisions": latest_decisions,
        }

    def get_graduation_report(self, programme_id: Optional[str] = None) -> Dict[str, Any]:
        audits = self.graduation.run_cohort_audit(programme_id=programme_id)
        eligible = [a for a in audits if a.eligibility_status.value == "ELIGIBLE"]
        conditional = [a for a in audits if a.eligibility_status.value == "CONDITIONAL"]
        ineligible = [a for a in audits if a.eligibility_status.value == "INELIGIBLE"]

        classification_dist: Dict[str, int] = {}
        for a in eligible:
            cls = a.degree_classification or "Unclassified"
            classification_dist[cls] = classification_dist.get(cls, 0) + 1

        return {
            "total_audited": len(audits),
            "eligible_count": len(eligible),
            "conditional_count": len(conditional),
            "ineligible_count": len(ineligible),
            "classification_distribution": classification_dist,
            "eligible_students": [a.model_dump(mode="json") for a in eligible],
            "conditional_students": [a.model_dump(mode="json") for a in conditional],
            "ineligible_students": [a.model_dump(mode="json") for a in ineligible],
        }
