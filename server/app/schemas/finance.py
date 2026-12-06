"""Pydantic request schemas for Fee Structures, Invoices, and Payments."""

from datetime import date
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, Field
from app.core.constants import FeeCategory, PaymentMethod
from app.models.fee import FeeItem


class FeeStructureCreate(BaseModel):
    programme_id: str
    academic_year: str
    study_year: int = Field(..., ge=1, le=7)
    fee_category: FeeCategory
    amount: Decimal = Field(..., ge=Decimal("0.00"))
    description: Optional[str] = None


class FeeInvoiceCreate(BaseModel):
    student_id: str
    academic_year_id: str
    semester_id: str
    items: List[FeeItem] = Field(..., min_length=1)
    invoice_number: Optional[str] = None
    due_date: Optional[date] = None


class PaymentCreate(BaseModel):
    student_id: str
    invoice_id: str
    transaction_reference: str = Field(..., min_length=3)
    amount_paid: Decimal = Field(..., gt=Decimal("0.00"))
    payment_method: PaymentMethod
    auto_verify: bool = Field(default=True)
    verified_by: Optional[str] = Field(default="FINANCE_OFFICER")
    notes: Optional[str] = None


class PaymentVerifyRequest(BaseModel):
    verified_by: str = Field(default="FINANCE_OFFICER")
