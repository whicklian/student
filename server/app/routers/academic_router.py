"""Academic calendar & curriculum REST router: Academic Years, Semesters, Course Units."""

from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from app.core.responses import APIResponse
from app.models.academic_year import AcademicYear
from app.models.course_unit import CourseUnit
from app.models.semester import Semester
from app.repositories.container import RepositoryContainer, get_container
from app.schemas.academic import AcademicYearCreate, CourseUnitCreate, SemesterCreate
from app.services.academic_calendar_service import AcademicCalendarService

router = APIRouter()


def get_service(container: RepositoryContainer = Depends(get_container)) -> AcademicCalendarService:
    return AcademicCalendarService(container)


@router.post("/academic-years", response_model=APIResponse[AcademicYear], status_code=status.HTTP_201_CREATED, tags=["Academic Years & Semesters"])
def create_academic_year(payload: AcademicYearCreate, service: AcademicCalendarService = Depends(get_service)):
    ay = service.create_academic_year(**payload.model_dump())
    return APIResponse(data=ay, message="Academic year created.")


@router.get("/academic-years", response_model=APIResponse[List[AcademicYear]], tags=["Academic Years & Semesters"])
def list_academic_years(service: AcademicCalendarService = Depends(get_service)):
    return APIResponse(data=service.list_academic_years())


@router.post("/semesters", response_model=APIResponse[Semester], status_code=status.HTTP_201_CREATED, tags=["Academic Years & Semesters"])
def create_semester(payload: SemesterCreate, service: AcademicCalendarService = Depends(get_service)):
    sem = service.create_semester(**payload.model_dump())
    return APIResponse(data=sem, message="Semester created.")


@router.get("/semesters", response_model=APIResponse[List[Semester]], tags=["Academic Years & Semesters"])
def list_semesters(
    academic_year_id: Optional[str] = Query(None),
    service: AcademicCalendarService = Depends(get_service),
):
    return APIResponse(data=service.list_semesters(academic_year_id=academic_year_id))


@router.post("/course-units", response_model=APIResponse[CourseUnit], status_code=status.HTTP_201_CREATED, tags=["Course Units"])
def create_course_unit(payload: CourseUnitCreate, service: AcademicCalendarService = Depends(get_service)):
    cu = service.create_course_unit(**payload.model_dump())
    return APIResponse(data=cu, message="Course unit created.")


@router.get("/course-units", response_model=APIResponse[List[CourseUnit]], tags=["Course Units"])
def list_course_units(
    programme_id: Optional[str] = Query(None),
    study_year: Optional[int] = Query(None),
    semester_designation: Optional[int] = Query(None),
    service: AcademicCalendarService = Depends(get_service),
):
    units = service.list_course_units(
        programme_id=programme_id,
        study_year=study_year,
        semester_designation=semester_designation,
    )
    return APIResponse(data=units)
