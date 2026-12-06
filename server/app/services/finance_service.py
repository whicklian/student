"""Financial management & clearance service using strict Decimal arithmetic.
Kept cleanly separate from academic calculations.
"""

from datetime import date
from decimal import Decimal
from typing import Any, Dict, List, Optional
from uuid import uuid4
from app.core.constants import FeeCategory, InvoiceStatus, PaymentMethod, PaymentStatus
from app.core.exceptions import (
    BusinessRuleViolationError,
    DuplicateEntityError,
    EntityNotFoundError,
)
from app.models.fee import FeeInvoice, FeeItem, FeeStructure
from app.models.payment import Payment
from app.repositories.container import RepositoryContainer
from app.services.audit_service import AuditService
from app.services.regulations import get_financial_clearance_threshold_percent


class FinanceService:
    """Handles fee structures, student invoicing, Decimal payments, reconciliation, and financial clearance."""

    def __init__(self, container: RepositoryContainer):
        self.container = container
        self.audit = AuditService(container)

    # ---- Fee Structures ----

    def create_fee_structure(
        self,
        programme_id: str,
        academic_year: str,
        study_year: int,
        fee_category: FeeCategory,
        amount: Decimal,
        description: Optional[str] = None,
    ) -> FeeStructure:
        if not self.container.programmes.exists(programme_id):
            raise EntityNotFoundError("Programme", programme_id)
        if amount < Decimal("0.00"):
            raise BusinessRuleViolationError("Fee structure amount cannot be negative.")

        structure = FeeStructure(
            programme_id=programme_id,
            academic_year=academic_year.strip(),
            study_year=study_year,
            fee_category=fee_category,
            amount=amount,
            description=description,
        )
        saved = self.container.fees.add_structure(structure)
        self.audit.record(
            "FEE_STRUCTURE_CREATED",
            "FeeStructure",
            saved.id,
            f"Created fee structure ({saved.fee_category.value}: {saved.amount}) for Year {study_year} ({academic_year})",
        )
        return saved

    def list_fee_structures(self, programme_id: Optional[str] = None) -> List[FeeStructure]:
        return self.container.fees.list_structures(programme_id=programme_id)

    # ---- Invoices ----

    def create_invoice(
        self,
        student_id: str,
        academic_year_id: str,
        semester_id: str,
        items: List[FeeItem],
        invoice_number: Optional[str] = None,
        due_date: Optional[date] = None,
        actor: str = "FINANCE_OFFICER",
    ) -> FeeInvoice:
        student = self.container.students.get(student_id)
        if not student:
            raise EntityNotFoundError("Student", student_id)
        if not self.container.academic_years.exists(academic_year_id):
            raise EntityNotFoundError("AcademicYear", academic_year_id)
        if not self.container.semesters.exists(semester_id):
            raise EntityNotFoundError("Semester", semester_id)
        if not items:
            raise BusinessRuleViolationError("Invoice must contain at least one fee item.")

        inv_no = (invoice_number or f"INV-{date.today().year}-{str(uuid4())[:8].upper()}").strip().upper()
        if self.container.fees.get_invoice_by_number(inv_no):
            raise DuplicateEntityError("FeeInvoice", "invoice_number", inv_no)

        normalized_items = [
            item if isinstance(item, FeeItem) else FeeItem(**item)
            for item in items
        ]
        total = sum((item.amount for item in normalized_items), Decimal("0.00"))
        invoice = FeeInvoice(
            student_id=student_id,
            invoice_number=inv_no,
            academic_year_id=academic_year_id,
            semester_id=semester_id,
            total_amount=total,
            paid_amount=Decimal("0.00"),
            outstanding_amount=total,
            due_date=due_date,
            status=InvoiceStatus.PAID if total == Decimal("0.00") else InvoiceStatus.PENDING,
            items=normalized_items,
        )
        saved = self.container.fees.add_invoice(invoice)
        self.audit.record(
            "INVOICE_ISSUED",
            "FeeInvoice",
            saved.id,
            f"Issued invoice {saved.invoice_number} to {student.registration_number} for {saved.total_amount}",
            actor=actor,
            details={"student_id": student_id, "total_amount": str(saved.total_amount)},
        )
        return saved

    # ---- Payments & Reconciliation ----

    def record_payment(
        self,
        student_id: str,
        invoice_id: str,
        transaction_reference: str,
        amount_paid: Decimal,
        payment_method: PaymentMethod,
        auto_verify: bool = True,
        verified_by: Optional[str] = "FINANCE_OFFICER",
        notes: Optional[str] = None,
    ) -> Payment:
        student = self.container.students.get(student_id)
        if not student:
            raise EntityNotFoundError("Student", student_id)
        invoice = self.container.fees.get_invoice(invoice_id)
        if not invoice:
            raise EntityNotFoundError("FeeInvoice", invoice_id)
        if invoice.student_id != student_id:
            raise BusinessRuleViolationError("Invoice does not belong to the specified student.")
        if invoice.status == InvoiceStatus.CANCELLED:
            raise BusinessRuleViolationError("Cannot record payment against a cancelled invoice.")
        if amount_paid <= Decimal("0.00"):
            raise BusinessRuleViolationError("Payment amount must be greater than zero.")

        ref = transaction_reference.strip().upper()
        if self.container.payments.get_by_reference(ref):
            raise DuplicateEntityError("Payment", "transaction_reference", ref)

        payment = Payment(
            student_id=student_id,
            invoice_id=invoice_id,
            transaction_reference=ref,
            amount_paid=amount_paid,
            payment_method=payment_method,
            verification_status=PaymentStatus.VERIFIED if auto_verify else PaymentStatus.PENDING,
            verified_by=verified_by if auto_verify else None,
            notes=notes,
        )
        saved = self.container.payments.add(payment)

        if auto_verify:
            self._reconcile_invoice(invoice_id)

        self.audit.record(
            "PAYMENT_RECORDED",
            "Payment",
            saved.id,
            f"Recorded payment {saved.transaction_reference} ({saved.amount_paid}) for {student.registration_number} [{saved.verification_status.value}]",
            actor=verified_by or "FINANCE_OFFICER",
            details={"invoice_id": invoice_id, "amount_paid": str(saved.amount_paid), "status": saved.verification_status.value},
        )
        return saved

    def verify_payment(self, payment_id: str, verified_by: str = "FINANCE_OFFICER") -> Payment:
        payment = self.container.payments.get(payment_id)
        if not payment:
            raise EntityNotFoundError("Payment", payment_id)
        if payment.verification_status == PaymentStatus.VERIFIED:
            return payment

        payment.verification_status = PaymentStatus.VERIFIED
        payment.verified_by = verified_by
        updated = self.container.payments.update(payment)
        self._reconcile_invoice(payment.invoice_id)

        self.audit.record(
            "PAYMENT_VERIFIED",
            "Payment",
            updated.id,
            f"Verified payment {updated.transaction_reference} ({updated.amount_paid})",
            actor=verified_by,
        )
        return updated

    def _reconcile_invoice(self, invoice_id: str) -> FeeInvoice:
        invoice = self.container.fees.get_invoice(invoice_id)
        if not invoice:
            raise EntityNotFoundError("FeeInvoice", invoice_id)

        verified_payments = [
            p for p in self.container.payments.get_by_invoice(invoice_id)
            if p.verification_status == PaymentStatus.VERIFIED
        ]
        total_paid = sum((p.amount_paid for p in verified_payments), Decimal("0.00"))
        outstanding = max(invoice.total_amount - total_paid, Decimal("0.00"))

        invoice.paid_amount = total_paid
        invoice.outstanding_amount = outstanding
        if total_paid > invoice.total_amount:
            invoice.status = InvoiceStatus.OVERPAID
        elif outstanding == Decimal("0.00"):
            invoice.status = InvoiceStatus.PAID
        elif total_paid > Decimal("0.00"):
            invoice.status = InvoiceStatus.PARTIALLY_PAID
        else:
            invoice.status = InvoiceStatus.PENDING

        return self.container.fees.update_invoice(invoice)

    # ---- Fee Statements & Financial Clearance ----

    def get_fee_statement(self, student_id: str) -> Dict[str, Any]:
        student = self.container.students.get(student_id)
        if not student:
            raise EntityNotFoundError("Student", student_id)

        invoices = self.container.fees.list_invoices_by_student(student_id)
        payments = self.container.payments.get_by_student(student_id)

        active_invoices = [inv for inv in invoices if inv.status != InvoiceStatus.CANCELLED]
        total_billed = sum((inv.total_amount for inv in active_invoices), Decimal("0.00"))
        total_verified_paid = sum(
            (p.amount_paid for p in payments if p.verification_status == PaymentStatus.VERIFIED),
            Decimal("0.00"),
        )
        balance = total_billed - total_verified_paid
        outstanding_balance = max(balance, Decimal("0.00"))
        overpayment_credit = max(-balance, Decimal("0.00"))

        return {
            "student_id": student_id,
            "registration_number": student.registration_number,
            "student_name": student.full_name,
            "total_billed": total_billed,
            "total_paid": total_verified_paid,
            "outstanding_balance": outstanding_balance,
            "overpayment_credit": overpayment_credit,
            "invoices": invoices,
            "payments": payments,
        }

    def evaluate_financial_clearance(self, student_id: str) -> Dict[str, Any]:
        """Evaluate whether a student satisfies configured financial clearance rules.
        Evaluated strictly independently of academic performance.
        """
        student = self.container.students.get(student_id)
        if not student:
            raise EntityNotFoundError("Student", student_id)
        programme = self.container.programmes.get(student.programme_id)
        if not programme:
            raise EntityNotFoundError("Programme", student.programme_id)

        statement = self.get_fee_statement(student_id)
        total_billed: Decimal = statement["total_billed"]
        total_paid: Decimal = statement["total_paid"]
        outstanding: Decimal = statement["outstanding_balance"]
        threshold_pct = get_financial_clearance_threshold_percent(programme)

        if total_billed == Decimal("0.00"):
            paid_pct = 100.0
            is_cleared = True
            reason = "Financially cleared: no outstanding fee balance."
        else:
            paid_pct = float(round((total_paid / total_billed) * Decimal("100"), 2))
            is_cleared = paid_pct >= threshold_pct
            if is_cleared:
                reason = f"Financially cleared: paid {paid_pct}% of billed fees (threshold {threshold_pct}%)."
            else:
                reason = (
                    f"NOT financially cleared: paid {paid_pct}% of billed fees "
                    f"(outstanding balance: {outstanding}, required threshold: {threshold_pct}%)."
                )

        return {
            "student_id": student_id,
            "registration_number": student.registration_number,
            "is_financially_cleared": is_cleared,
            "total_billed": total_billed,
            "total_paid": total_paid,
            "outstanding_balance": outstanding,
            "overpayment_credit": statement["overpayment_credit"],
            "paid_percentage": paid_pct,
            "required_clearance_percentage": threshold_pct,
            "reason": reason,
        }
