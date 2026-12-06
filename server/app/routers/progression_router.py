"""Academic Calculations, Degree Classification, and Academic Progression REST router."""

from typing import Any, Dict, List
from fastapi import APIRouter, Depends, Query
from app.core.responses import APIResponse
from app.models.progression import ProgressionDecision
from app.repositories.container import RepositoryContainer, get_container
from app.schemas.progression import ProgressionEvaluateRequest
from app.services.academic_calculation_service import AcademicCalculationService
from app.services.classification_service import ClassificationService
from app.services.progression_service import ProgressionService

router = APIRouter()


@router.get("/students/{student_id}/semester-average", response_model=APIResponse[Dict[str, Any]], tags=["Academic Calculations"])
def get_semester_average(
    student_id: str,
    academic_year_id: str = Query(...),
    semester_id: str = Query(...),
    container: RepositoryContainer = Depends(get_container),
):
    service = AcademicCalculationService(container)
    return APIResponse(data=service.calculate_semester_average(student_id, academic_year_id, semester_id))


@router.get("/students/{student_id}/cumulative-average", response_model=APIResponse[Dict[str, Any]], tags=["Academic Calculations"])
def get_cumulative_average(student_id: str, container: RepositoryContainer = Depends(get_container)):
    service = AcademicCalculationService(container)
    return APIResponse(data=service.calculate_cumulative_average(student_id))


@router.get("/students/{student_id}/classification", response_model=APIResponse[Dict[str, Any]], tags=["Degree Classification"])
def get_degree_classification(student_id: str, container: RepositoryContainer = Depends(get_container)):
    service = ClassificationService(container)
    return APIResponse(data=service.evaluate_classification(student_id))


@router.post("/progression/evaluate/{student_id}", response_model=APIResponse[ProgressionDecision], tags=["Academic Progression"])
def evaluate_progression(
    student_id: str,
    payload: ProgressionEvaluateRequest,
    container: RepositoryContainer = Depends(get_container),
):
    service = ProgressionService(container)
    decision = service.evaluate_progression(
        student_id=student_id,
        academic_year_id=payload.academic_year_id,
        semester_id=payload.semester_id,
        advance_study_year=payload.advance_study_year,
        actor=payload.actor,
    )
    return APIResponse(data=decision, message=f"Progression decision: {decision.outcome.value}")


@router.get("/students/{student_id}/progression-history", response_model=APIResponse[List[ProgressionDecision]], tags=["Academic Progression"])
def get_progression_history(student_id: str, container: RepositoryContainer = Depends(get_container)):
    service = ProgressionService(container)
    return APIResponse(data=service.get_progression_history(student_id))
