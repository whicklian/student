"""Special Examinations and Supplementary Examinations REST router."""

from typing import Dict, List, Optional
from fastapi import APIRouter, Depends, Query, status
from app.core.responses import APIResponse
from app.models.exam import SpecialExamApplication
from app.models.registration import CourseRegistration
from app.repositories.container import RepositoryContainer, get_container
from app.schemas.academic import (
    SpecialExamApplyRequest,
    SpecialExamReviewRequest,
    SupplementaryExamRegisterRequest,
)
from app.services.exam_service import ExamService

router = APIRouter(tags=["Special & Supplementary Examinations"])


def get_service(container: RepositoryContainer = Depends(get_container)) -> ExamService:
    return ExamService(container)


@router.post("/exams/special/apply", response_model=APIResponse[SpecialExamApplication], status_code=status.HTTP_201_CREATED)
def apply_special_exam(payload: SpecialExamApplyRequest, service: ExamService = Depends(get_service)):
    app_rec = service.apply_special_exam(**payload.model_dump())
    return APIResponse(data=app_rec, message="Special examination application submitted.")


@router.post("/exams/special/{application_id}/review", response_model=APIResponse[SpecialExamApplication])
def review_special_exam(
    application_id: str,
    payload: SpecialExamReviewRequest,
    service: ExamService = Depends(get_service),
):
    app_rec = service.review_special_exam(application_id, **payload.model_dump())
    return APIResponse(data=app_rec, message=f"Special exam application {app_rec.status.value.lower()}.")


@router.get("/exams/special", response_model=APIResponse[List[SpecialExamApplication]])
def list_special_exams(
    student_id: Optional[str] = Query(None),
    service: ExamService = Depends(get_service),
):
    return APIResponse(data=service.list_special_exams(student_id=student_id))


@router.get("/exams/supplementary/eligible/{student_id}", response_model=APIResponse[List[Dict]])
def get_supplementary_eligible(student_id: str, service: ExamService = Depends(get_service)):
    return APIResponse(data=service.get_supplementary_eligible_units(student_id))


@router.post("/exams/supplementary/register", response_model=APIResponse[CourseRegistration], status_code=status.HTTP_201_CREATED)
def register_supplementary(payload: SupplementaryExamRegisterRequest, service: ExamService = Depends(get_service)):
    reg = service.register_supplementary_exam(**payload.model_dump())
    return APIResponse(data=reg, message="Supplementary examination registration successful.")
