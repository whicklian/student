"""Graduation Eligibility & Clearance Audit Service.
Evaluates academic clearance, financial clearance (separately), and administrative holds.
"""

from datetime import date
from decimal import Decimal
from typing import List, Optional
from app.core.constants import (
    GraduationEligibilityStatus,
    SpecialExamStatus,
    StudentStatus,
)
from app.core.exceptions import EntityNotFoundError
from app.models.graduation import GraduationAuditRecord
from app.repositories.container import RepositoryContainer
from app.services.academic_calculation_service import AcademicCalculationService
from app.services.audit_service import AuditService
from app.services.classification_service import ClassificationService
from app.services.finance_service import FinanceService


class GraduationService:
    """Performs 7-point graduation eligibility audits and maintains graduation lists."""

    def __init__(self, container: RepositoryContainer):
        self.container = container
        self.calculations = AcademicCalculationService(container)
        self.classification = ClassificationService(container)
        self.finance = FinanceService(container)
        self.audit = AuditService(container)

    def evaluate_graduation_eligibility(
        self,
        student_id: str,
        graduating_year: Optional[int] = None,
        actor: str = "SENATE_AUDIT",
    ) -> GraduationAuditRecord:
        student = self.container.students.get(student_id)
        if not student:
            raise EntityNotFoundError("Student", student_id)
        programme = self.container.programmes.get(student.programme_id)
        if not programme:
            raise EntityNotFoundError("Programme", student.programme_id)

        cum = self.calculations.calculate_cumulative_average(student_id)
        class_info = self.classification.evaluate_classification(student_id)
        fin_clearance = self.finance.evaluate_financial_clearance(student_id)

        # 1. Check all compulsory/core programme units
        programme_courses = self.container.course_units.get_by_programme(programme.id)
        core_course_ids = [c.id for c in programme_courses if c.is_core]
        passed_set = set(cum["passed_course_unit_ids"])
        missing_core_ids = [cid for cid in core_course_ids if cid not in passed_set]
        failed_ids = cum["failed_course_unit_ids"]
        outstanding_unit_ids = sorted(list(set(missing_core_ids + failed_ids)))

        # 2. Check credit accumulation
        accumulated_credits = cum["completed_credit_units"]
        required_credits = programme.required_credit_units
        credits_met = accumulated_credits >= required_credits

        # 3. Check pending special exams
        pending_specials = [
            s for s in self.container.special_exams.get_by_student(student_id)
            if s.status in (SpecialExamStatus.APPLIED, SpecialExamStatus.APPROVED)
        ]

        # 4. Academic clearance determination
        academic_reasons: List[str] = []
        if not credits_met:
            academic_reasons.append(f"Insufficient credits ({accumulated_credits}/{required_credits}).")
        if missing_core_ids:
            academic_reasons.append(f"Missing {len(missing_core_ids)} compulsory programme course unit(s).")
        if failed_ids:
            academic_reasons.append(f"Has {len(failed_ids)} unpassed failed course unit(s).")
        if pending_specials:
            academic_reasons.append(f"Has {len(pending_specials)} pending Special Examination(s).")
        if student.student_status in (StudentStatus.SUSPENDED, StudentStatus.WITHDRAWN):
            academic_reasons.append(f"Student status is {student.student_status.value}.")

        academic_clearance = len(academic_reasons) == 0

        # 5. Financial clearance (strictly evaluated separately!)
        financial_clearance = bool(fin_clearance["is_financially_cleared"])
        outstanding_balance: Decimal = fin_clearance["outstanding_balance"]

        # 6. Administrative holds
        holds = list(student.administrative_holds)

        # 7. Overall Eligibility Status
        notes: List[str] = []
        if academic_clearance and financial_clearance and not holds:
            eligibility_status = GraduationEligibilityStatus.ELIGIBLE
            notes.append(
                f"ELIGIBLE FOR GRADUATION with {class_info['classification']} (CWA {cum['cwa']}%). "
                f"All academic, financial, and administrative requirements satisfied."
            )
        elif academic_clearance and (not financial_clearance or holds):
            eligibility_status = GraduationEligibilityStatus.CONDITIONAL
            notes.append("Academically cleared, but graduation is HELD pending non-academic clearance:")
            if not financial_clearance:
                notes.append(fin_clearance["reason"])
            if holds:
                notes.append(f"Active administrative holds: {', '.join(holds)}.")
        else:
            eligibility_status = GraduationEligibilityStatus.INELIGIBLE
            notes.append("INELIGIBLE FOR GRADUATION due to unmet academic requirements:")
            notes.extend(academic_reasons)
            if not financial_clearance:
                notes.append(fin_clearance["reason"])
            if holds:
                notes.append(f"Active administrative holds: {', '.join(holds)}.")

        record = GraduationAuditRecord(
            student_id=student_id,
            programme_id=programme.id,
            academic_clearance=academic_clearance,
            financial_clearance=financial_clearance,
            administrative_holds=holds,
            required_credits=required_credits,
            accumulated_credits=accumulated_credits,
            outstanding_course_unit_ids=outstanding_unit_ids,
            final_cwa=cum["cwa"] if cum["attempted_credit_units"] > 0 else None,
            degree_classification=class_info["classification"] if academic_clearance else None,
            outstanding_balance=outstanding_balance,
            eligibility_status=eligibility_status,
            audit_notes=" ".join(notes),
            graduating_year=graduating_year or date.today().year,
        )
        saved = self.container.graduations.add(record)

        self.audit.record(
            "GRADUATION_AUDIT_COMPLETED",
            "GraduationAuditRecord",
            saved.id,
            f"Graduation audit for {student.registration_number}: {saved.eligibility_status.value}",
            actor=actor,
            details={
                "academic_clearance": academic_clearance,
                "financial_clearance": financial_clearance,
                "classification": saved.degree_classification,
            },
        )
        return saved

    def run_cohort_audit(self, programme_id: Optional[str] = None, graduating_year: Optional[int] = None) -> List[GraduationAuditRecord]:
        students = (
            self.container.students.get_by_programme(programme_id)
            if programme_id
            else self.container.students.list(limit=10_000)
        )
        return [
            self.evaluate_graduation_eligibility(s.id, graduating_year=graduating_year)
            for s in students
        ]

    def list_eligible_students(self) -> List[GraduationAuditRecord]:
        return self.container.graduations.list_eligible()
