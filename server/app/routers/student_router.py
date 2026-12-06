"""Student management REST router."""

from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from app.core.constants import StudentStatus
from app.core.responses import APIResponse
from app.models.student import Student
from app.repositories.container import RepositoryContainer, get_container
from app.schemas.student import AdministrativeHoldRequest, StudentCreate, StudentUpdate
from app.services.student_service import StudentService

router = APIRouter(tags=["Students"])


def get_service(container: RepositoryContainer = Depends(get_container)) -> StudentService:
    return StudentService(container)


@router.post("/students", response_model=APIResponse[Student], status_code=status.HTTP_201_CREATED)
def create_student(payload: StudentCreate, service: StudentService = Depends(get_service)):
    student = service.create_student(**payload.model_dump())
    return APIResponse(data=student, message="Student admitted successfully.")


@router.get("/students", response_model=APIResponse[List[Student]])
def list_students(
    programme_id: Optional[str] = Query(None),
    status_filter: Optional[StudentStatus] = Query(None, alias="status"),
    study_year: Optional[int] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    service: StudentService = Depends(get_service),
):
    students = service.list_students(
        programme_id=programme_id,
        status=status_filter,
        study_year=study_year,
        skip=skip,
        limit=limit,
    )
    return APIResponse(data=students, meta={"count": len(students)})


@router.get("/students/{student_id}", response_model=APIResponse[Student])
def get_student(student_id: str, service: StudentService = Depends(get_service)):
    return APIResponse(data=service.get_student(student_id))


@router.patch("/students/{student_id}", response_model=APIResponse[Student])
def update_student(student_id: str, payload: StudentUpdate, service: StudentService = Depends(get_service)):
    student = service.update_student(student_id, **payload.model_dump(exclude_unset=True))
    return APIResponse(data=student, message="Student record updated.")


@router.post("/students/{student_id}/holds", response_model=APIResponse[Student])
def add_hold(student_id: str, payload: AdministrativeHoldRequest, service: StudentService = Depends(get_service)):
    student = service.add_administrative_hold(student_id, payload.hold_reason, actor=payload.actor)
    return APIResponse(data=student, message="Administrative hold added.")


@router.delete("/students/{student_id}/holds", response_model=APIResponse[Student])
def remove_hold(student_id: str, payload: AdministrativeHoldRequest, service: StudentService = Depends(get_service)):
    student = service.remove_administrative_hold(student_id, payload.hold_reason, actor=payload.actor)
    return APIResponse(data=student, message="Administrative hold removed.")


@router.delete("/students/{student_id}", response_model=APIResponse[Student])
def delete_student(student_id: str, service: StudentService = Depends(get_service)):
    student = service.delete_student(student_id)
    return APIResponse(data=student, message=f"Student {student.registration_number} deleted.")
