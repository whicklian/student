"""Graduation Management & Eligibility Audit REST router."""

from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from app.core.responses import APIResponse
from app.models.graduation import GraduationAuditRecord
from app.repositories.container import RepositoryContainer, get_container
from app.schemas.progression import GraduationCohortAuditRequest
from app.services.graduation_service import GraduationService

router = APIRouter(tags=["Graduation Management"])


def get_service(container: RepositoryContainer = Depends(get_container)) -> GraduationService:
    return GraduationService(container)


@router.get("/students/{student_id}/graduation-eligibility", response_model=APIResponse[GraduationAuditRecord])
def check_graduation_eligibility(
    student_id: str,
    graduating_year: Optional[int] = Query(None),
    service: GraduationService = Depends(get_service),
):
    record = service.evaluate_graduation_eligibility(student_id, graduating_year=graduating_year)
    return APIResponse(data=record, message=f"Graduation status: {record.eligibility_status.value}")


@router.post("/graduation/audit", response_model=APIResponse[List[GraduationAuditRecord]])
def run_cohort_graduation_audit(
    payload: GraduationCohortAuditRequest,
    service: GraduationService = Depends(get_service),
):
    records = service.run_cohort_audit(
        programme_id=payload.programme_id,
        graduating_year=payload.graduating_year,
    )
    return APIResponse(data=records, message=f"Audited {len(records)} student(s).")


@router.get("/graduation/eligible-students", response_model=APIResponse[List[GraduationAuditRecord]])
def list_eligible_students(service: GraduationService = Depends(get_service)):
    return APIResponse(data=service.list_eligible_students())
