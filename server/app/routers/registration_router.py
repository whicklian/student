"""Course registration REST router."""

from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from app.core.responses import APIResponse
from app.models.registration import CourseRegistration
from app.repositories.container import RepositoryContainer, get_container
from app.schemas.academic import CourseRegistrationCreate
from app.services.registration_service import RegistrationService

router = APIRouter(tags=["Course Registrations"])


def get_service(container: RepositoryContainer = Depends(get_container)) -> RegistrationService:
    return RegistrationService(container)


@router.post("/registrations", response_model=APIResponse[CourseRegistration], status_code=status.HTTP_201_CREATED)
def register_course(payload: CourseRegistrationCreate, service: RegistrationService = Depends(get_service)):
    reg = service.register_course(**payload.model_dump())
    return APIResponse(data=reg, message="Course registration successful.")


@router.post("/registrations/{registration_id}/cancel", response_model=APIResponse[CourseRegistration])
def cancel_registration(registration_id: str, service: RegistrationService = Depends(get_service)):
    reg = service.cancel_registration(registration_id)
    return APIResponse(data=reg, message="Course registration cancelled.")


@router.get("/students/{student_id}/registrations", response_model=APIResponse[List[CourseRegistration]])
def get_student_registrations(
    student_id: str,
    academic_year_id: Optional[str] = Query(None),
    semester_id: Optional[str] = Query(None),
    include_cancelled: bool = Query(False),
    service: RegistrationService = Depends(get_service),
):
    regs = service.get_student_registrations(
        student_id=student_id,
        academic_year_id=academic_year_id,
        semester_id=semester_id,
        include_cancelled=include_cancelled,
    )
    return APIResponse(data=regs)
