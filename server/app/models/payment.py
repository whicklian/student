"""Payment domain model representing financial transactions from students."""

from datetime import date
from decimal import Decimal
from typing import Optional
from pydantic import Field
from app.core.constants import PaymentMethod, PaymentStatus
from app.models.base import BaseEntity


class Payment(BaseEntity):
    """Represents a receipted financial transaction allocated to an invoice."""
    student_id: str = Field(..., description="Foreign key reference to Student.")
    invoice_id: str = Field(..., description="Foreign key reference to FeeInvoice.")
    transaction_reference: str = Field(..., description="Unique bank/processor transaction ID.")
    amount_paid: Decimal = Field(..., gt=Decimal("0.00"), description="Monetary value paid in Decimal.")
    payment_method: PaymentMethod = Field(..., description="Channel of payment.")
    payment_date: date = Field(default_factory=lambda: date.today(), description="Date transaction was recorded.")
    verification_status: PaymentStatus = Field(default=PaymentStatus.PENDING, description="Verification state.")
    verified_by: Optional[str] = Field(None, description="Identifier of verifying finance officer.")
    notes: Optional[str] = Field(None, description="Additional notes or reconciliation metadata.")
