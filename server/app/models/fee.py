"""Fee domain model representing university fee structures and student fee invoices."""

from datetime import date
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, Field
from app.core.constants import FeeCategory, InvoiceStatus
from app.models.base import BaseEntity


class FeeItem(BaseModel):
    """An individual line item within a fee structure or invoice."""
    category: FeeCategory = Field(..., description="Category of the fee.")
    description: str = Field(..., description="Description of the fee item.")
    amount: Decimal = Field(..., ge=Decimal("0.00"), description="Monetary amount in Decimal.")


class FeeStructure(BaseEntity):
    """Institutional fee policy configured per programme, academic year, and study year."""
    programme_id: str = Field(..., description="Foreign key reference to Programme.")
    academic_year: str = Field(..., description="Academic year session, e.g. '2025/2026'.")
    study_year: int = Field(..., ge=1, le=7, description="Study year (1, 2, 3, etc.).")
    fee_category: FeeCategory = Field(..., description="Primary fee grouping.")
    amount: Decimal = Field(..., ge=Decimal("0.00"), description="Total scheduled fee amount.")
    description: Optional[str] = Field(None, description="Fee explanation or breakdown notes.")


class FeeInvoice(BaseEntity):
    """A financial fee invoice issued to a student for an academic term."""
    student_id: str = Field(..., description="Foreign key reference to Student.")
    invoice_number: str = Field(..., description="Unique institutional invoice identifier.")
    academic_year_id: str = Field(..., description="Foreign key reference to AcademicYear.")
    semester_id: str = Field(..., description="Foreign key reference to Semester.")
    total_amount: Decimal = Field(..., ge=Decimal("0.00"), description="Total billed amount.")
    paid_amount: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0.00"), description="Cumulative sum paid.")
    outstanding_amount: Decimal = Field(..., ge=Decimal("0.00"), description="Remaining uncollected balance.")
    invoice_date: date = Field(default_factory=lambda: date.today(), description="Date invoice was issued.")
    due_date: Optional[date] = Field(None, description="Payment deadline date.")
    status: InvoiceStatus = Field(default=InvoiceStatus.PENDING, description="Settlement status.")
    items: List[FeeItem] = Field(default_factory=list, description="Itemized billing breakdown.")
