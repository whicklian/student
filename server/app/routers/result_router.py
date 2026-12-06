"""Assessments, Examination Results, and Official Transcript REST router."""

from typing import Any, Dict, List
from fastapi import APIRouter, Depends, Query, status
from app.core.responses import APIResponse
from app.models.assessment import Assessment
from app.models.result import Result
from app.repositories.container import RepositoryContainer, get_container
from app.schemas.academic import AssessmentCreate, ResultCreate
from app.services.assessment_service import AssessmentService
from app.services.reporting_service import ReportingService
from app.services.result_service import ResultService

router = APIRouter()


@router.post("/assessments", response_model=APIResponse[Assessment], status_code=status.HTTP_201_CREATED, tags=["Assessments & Continuous Evaluation"])
def record_assessment(payload: AssessmentCreate, container: RepositoryContainer = Depends(get_container)):
    service = AssessmentService(container)
    assessment = service.record_assessment(**payload.model_dump())
    return APIResponse(data=assessment, message="Assessment recorded successfully.")


@router.get("/registrations/{registration_id}/assessments", response_model=APIResponse[List[Assessment]], tags=["Assessments & Continuous Evaluation"])
def list_registration_assessments(registration_id: str, container: RepositoryContainer = Depends(get_container)):
    service = AssessmentService(container)
    return APIResponse(data=service.get_registration_assessments(registration_id))


@router.post("/results", response_model=APIResponse[Result], status_code=status.HTTP_201_CREATED, tags=["Examination Results"])
def compile_result(payload: ResultCreate, container: RepositoryContainer = Depends(get_container)):
    service = ResultService(container)
    result = service.compile_or_create_result(**payload.model_dump())
    return APIResponse(data=result, message="Result compiled in DRAFT status.")


@router.post("/results/{result_id}/publish", response_model=APIResponse[Result], tags=["Examination Results"])
def publish_result(result_id: str, container: RepositoryContainer = Depends(get_container)):
    service = ResultService(container)
    result = service.publish_result(result_id)
    return APIResponse(data=result, message="Result officially published.")


@router.get("/students/{student_id}/results", response_model=APIResponse[List[Result]], tags=["Examination Results"])
def list_student_results(
    student_id: str,
    published_only: bool = Query(True),
    container: RepositoryContainer = Depends(get_container),
):
    service = ResultService(container)
    return APIResponse(data=service.get_student_results(student_id, published_only=published_only))


@router.get("/students/{student_id}/transcript", response_model=APIResponse[Dict[str, Any]], tags=["Academic & Financial Reporting"])
def get_transcript(student_id: str, container: RepositoryContainer = Depends(get_container)):
    service = ReportingService(container)
    return APIResponse(data=service.get_student_transcript(student_id))
