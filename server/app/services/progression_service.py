"""Automated Academic Progression Engine.
Enforces university academic standing rules in real time:
- Students who fail courses or have pending special/supplementary exams DO NOT advance to the next study year.
- Only students meeting progression standards advance to the next study year or graduate to COMPLETED.
"""

from typing import List
from app.core.constants import (
    ProgressionOutcome,
    SpecialExamStatus,
    StudentStatus,
)
from app.core.exceptions import EntityNotFoundError
from app.models.progression import ProgressionDecision
from app.repositories.container import RepositoryContainer
from app.services.academic_calculation_service import AcademicCalculationService
from app.services.audit_service import AuditService
from app.services.regulations import get_progression_regulations


class ProgressionService:
    """Evaluates academic standing and enforces year-to-year progression rules."""

    def __init__(self, container: RepositoryContainer):
        self.container = container
        self.calculations = AcademicCalculationService(container)
        self.audit = AuditService(container)

    def evaluate_progression(
        self,
        student_id: str,
        academic_year_id: str,
        semester_id: str,
        advance_study_year: bool = True,
        actor: str = "SENATE_ENGINE",
    ) -> ProgressionDecision:
        student = self.container.students.get(student_id)
        if not student:
            raise EntityNotFoundError("Student", student_id)
        programme = self.container.programmes.get(student.programme_id)
        if not programme:
            raise EntityNotFoundError("Programme", student.programme_id)
        if not self.container.academic_years.exists(academic_year_id):
            raise EntityNotFoundError("AcademicYear", academic_year_id)
        if not self.container.semesters.exists(semester_id):
            raise EntityNotFoundError("Semester", semester_id)

        rules = get_progression_regulations(programme)
        sem_perf = self.calculations.calculate_semester_average(student_id, academic_year_id, semester_id)
        cum_perf = self.calculations.calculate_cumulative_average(student_id)

        swa = sem_perf["swa"]
        cwa = cum_perf["cwa"]
        # Use cumulative unresolved failed courses (so passing a supplementary or special exam clears a failure!)
        unresolved_failed_ids = cum_perf["failed_course_unit_ids"]
        completed_credits = cum_perf["completed_credit_units"]

        # Check for pending/approved Special Exams that have not yet been completed & published
        pending_specials = [
            app_rec for app_rec in self.container.special_exams.get_by_student(student_id)
            if app_rec.status in (SpecialExamStatus.APPLIED, SpecialExamStatus.APPROVED)
        ]

        # Decision logic — strictly blocks next-year progression when student has failures or pending exams
        outcome: ProgressionOutcome
        reason: str
        should_advance_year = False
        mark_completed = False

        if pending_specials:
            outcome = ProgressionOutcome.SPECIAL_EXAM_PENDING
            reason = (
                f"Progression to next year is HELD: student has {len(pending_specials)} pending/approved "
                f"Special Examination(s) that must be sat and published before progression."
            )
        elif len(unresolved_failed_ids) > rules["max_supplementary_units"]:
            outcome = ProgressionOutcome.REPEAT_YEAR
            reason = (
                f"FAILED TO PROGRESS: student has {len(unresolved_failed_ids)} failed course unit(s), "
                f"exceeding the maximum supplementary limit of {rules['max_supplementary_units']}. "
                f"Student must REPEAT Year {student.current_study_year} and cannot advance to Year {student.current_study_year + 1}."
            )
        elif len(unresolved_failed_ids) > 0:
            if rules["require_all_units_passed_for_next_year"]:
                outcome = ProgressionOutcome.SUPPLEMENTARY_REQUIRED
                reason = (
                    f"PROGRESSION BLOCKED: student failed {len(unresolved_failed_ids)} course unit(s). "
                    f"Student remains in Year {student.current_study_year} and must sit and pass Supplementary "
                    f"Examination(s) before advancing to Year {student.current_study_year + 1}."
                )
            elif rules["allow_progression_with_outstanding"] and len(unresolved_failed_ids) <= rules["max_outstanding_to_progress"]:
                outcome = ProgressionOutcome.PROGRESSED_WITH_OUTSTANDING
                should_advance_year = advance_study_year
                reason = (
                    f"Progressed with {len(unresolved_failed_ids)} outstanding course unit(s) "
                    f"(within allowed carry-over limit of {rules['max_outstanding_to_progress']})."
                )
            else:
                outcome = ProgressionOutcome.REPEAT_COURSE_UNIT
                reason = (
                    f"PROGRESSION BLOCKED: student must repeat {len(unresolved_failed_ids)} failed course unit(s) "
                    f"before advancing beyond Year {student.current_study_year}."
                )
        elif cwa < rules["probation_threshold_cwa"]:
            # Count prior consecutive probations
            history = self.container.progressions.get_by_student(student_id)
            history.sort(key=lambda d: d.decision_date, reverse=True)
            consecutive_probations = 0
            for dec in history:
                if dec.outcome == ProgressionOutcome.ACADEMIC_PROBATION:
                    consecutive_probations += 1
                else:
                    break
            if consecutive_probations + 1 >= rules["max_consecutive_probations"]:
                outcome = ProgressionOutcome.SUSPENDED_ACADEMIC_REVIEW
                reason = (
                    f"PROGRESSION BLOCKED: CWA ({cwa}%) is below probation threshold ({rules['probation_threshold_cwa']}%) "
                    f"after {consecutive_probations} prior probation(s). Student suspended pending academic review."
                )
                student.student_status = StudentStatus.SUSPENDED
                self.container.students.update(student)
            else:
                outcome = ProgressionOutcome.ACADEMIC_PROBATION
                reason = (
                    f"PROGRESSION BLOCKED: CWA ({cwa}%) is below probation threshold ({rules['probation_threshold_cwa']}%). "
                    f"Student placed on Academic Probation in Year {student.current_study_year}."
                )
        elif swa < rules["minimum_swa"] or cwa < rules["minimum_cwa"]:
            outcome = ProgressionOutcome.REPEAT_SEMESTER
            reason = (
                f"PROGRESSION BLOCKED: SWA ({swa}%) or CWA ({cwa}%) is below minimum standing "
                f"(min SWA {rules['minimum_swa']}%, min CWA {rules['minimum_cwa']}%)."
            )
        else:
            # All units passed and averages meet institutional requirements!
            if (
                student.current_study_year >= programme.study_duration
                and completed_credits >= programme.required_credit_units
            ):
                outcome = ProgressionOutcome.COMPLETED
                mark_completed = True
                reason = (
                    f"COMPLETED: student passed all units with CWA {cwa}% and accumulated "
                    f"{completed_credits}/{programme.required_credit_units} required credit units."
                )
            else:
                outcome = ProgressionOutcome.PROGRESSED
                should_advance_year = advance_study_year
                if should_advance_year and student.current_study_year < programme.study_duration:
                    reason = (
                        f"PROGRESSED: student passed all units (SWA {swa}%, CWA {cwa}%) "
                        f"and advances from Year {student.current_study_year} to Year {student.current_study_year + 1}."
                    )
                else:
                    reason = (
                        f"PROGRESSED: student passed all units in good standing (SWA {swa}%, CWA {cwa}%) "
                        f"in Year {student.current_study_year}."
                    )

        decision = ProgressionDecision(
            student_id=student_id,
            academic_year_id=academic_year_id,
            semester_id=semester_id,
            study_year=student.current_study_year,
            swa=swa,
            cwa=cwa,
            attempted_credit_units=sem_perf["attempted_credit_units"],
            passed_credit_units=sem_perf["passed_credit_units"],
            cumulative_completed_credit_units=completed_credits,
            failed_course_unit_ids=unresolved_failed_ids,
            outcome=outcome,
            decision_reason=reason,
            is_official=True,
        )
        saved = self.container.progressions.add(decision)

        # Apply real-time study year / status mutation ONLY when progression succeeded
        if mark_completed:
            student.student_status = StudentStatus.COMPLETED
            self.container.students.update(student)
        elif should_advance_year and student.current_study_year < programme.study_duration:
            student.current_study_year += 1
            self.container.students.update(student)

        self.audit.record(
            "PROGRESSION_EVALUATED",
            "ProgressionDecision",
            saved.id,
            f"{student.registration_number}: {saved.outcome.value} (Study Year now {student.current_study_year})",
            actor=actor,
            details={
                "student_id": student_id,
                "outcome": saved.outcome.value,
                "study_year_after": student.current_study_year,
                "failed_units_count": len(unresolved_failed_ids),
                "swa": swa,
                "cwa": cwa,
            },
        )
        return saved

    def get_progression_history(self, student_id: str) -> List[ProgressionDecision]:
        if not self.container.students.exists(student_id):
            raise EntityNotFoundError("Student", student_id)
        history = self.container.progressions.get_by_student(student_id)
        history.sort(key=lambda d: d.decision_date, reverse=True)
        return history
