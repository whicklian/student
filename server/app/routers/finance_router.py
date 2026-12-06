"""Financial Management & Clearance REST router."""

from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, Query, status
from app.core.responses import APIResponse
from app.models.fee import FeeInvoice, FeeStructure
from app.models.payment import Payment
from app.repositories.container import RepositoryContainer, get_container
from app.schemas.finance import (
    FeeInvoiceCreate,
    FeeStructureCreate,
    PaymentCreate,
    PaymentVerifyRequest,
)
from app.services.finance_service import FinanceService

router = APIRouter()


def get_service(container: RepositoryContainer = Depends(get_container)) -> FinanceService:
    return FinanceService(container)


@router.post("/fees/structures", response_model=APIResponse[FeeStructure], status_code=status.HTTP_201_CREATED, tags=["Fee Structures & Invoicing"])
def create_fee_structure(payload: FeeStructureCreate, service: FinanceService = Depends(get_service)):
    fs = service.create_fee_structure(**payload.model_dump())
    return APIResponse(data=fs, message="Fee structure created.")


@router.get("/fees/structures", response_model=APIResponse[List[FeeStructure]], tags=["Fee Structures & Invoicing"])
def list_fee_structures(
    programme_id: Optional[str] = Query(None),
    service: FinanceService = Depends(get_service),
):
    return APIResponse(data=service.list_fee_structures(programme_id=programme_id))


@router.post("/fees/invoices", response_model=APIResponse[FeeInvoice], status_code=status.HTTP_201_CREATED, tags=["Fee Structures & Invoicing"])
def create_invoice(payload: FeeInvoiceCreate, service: FinanceService = Depends(get_service)):
    inv = service.create_invoice(**payload.model_dump())
    return APIResponse(data=inv, message="Fee invoice issued.")


@router.post("/fees/payments", response_model=APIResponse[Payment], status_code=status.HTTP_201_CREATED, tags=["Payments & Reconciliation"])
def record_payment(payload: PaymentCreate, service: FinanceService = Depends(get_service)):
    pmt = service.record_payment(**payload.model_dump())
    return APIResponse(data=pmt, message="Payment recorded.")


@router.post("/fees/payments/{payment_id}/verify", response_model=APIResponse[Payment], tags=["Payments & Reconciliation"])
def verify_payment(
    payment_id: str,
    payload: PaymentVerifyRequest,
    service: FinanceService = Depends(get_service),
):
    pmt = service.verify_payment(payment_id, verified_by=payload.verified_by)
    return APIResponse(data=pmt, message="Payment verified and invoice reconciled.")


@router.get("/students/{student_id}/fee-statement", response_model=APIResponse[Dict[str, Any]], tags=["Payments & Reconciliation"])
def get_fee_statement(student_id: str, service: FinanceService = Depends(get_service)):
    return APIResponse(data=service.get_fee_statement(student_id))


@router.get("/students/{student_id}/financial-clearance", response_model=APIResponse[Dict[str, Any]], tags=["Payments & Reconciliation"])
def get_financial_clearance(student_id: str, service: FinanceService = Depends(get_service)):
    return APIResponse(data=service.evaluate_financial_clearance(student_id))
