"""Institutional hierarchy REST router: Institutions, Schools/Faculties, Departments, Programmes."""

from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from app.core.responses import APIResponse
from app.models.department import Department
from app.models.faculty import Faculty
from app.models.institution import Institution
from app.models.programme import Programme
from app.repositories.container import RepositoryContainer, get_container
from app.schemas.institutional import (
    DepartmentCreate,
    FacultyCreate,
    InstitutionCreate,
    ProgrammeCreate,
    ProgrammeRegulationsUpdate,
)
from app.services.institutional_service import InstitutionalService

router = APIRouter()


def get_service(container: RepositoryContainer = Depends(get_container)) -> InstitutionalService:
    return InstitutionalService(container)


# ---- Institutions ----

@router.post("/institutions", response_model=APIResponse[Institution], status_code=status.HTTP_201_CREATED, tags=["Faculties & Institutional Structure"])
def create_institution(payload: InstitutionCreate, service: InstitutionalService = Depends(get_service)):
    inst = service.create_institution(**payload.model_dump())
    return APIResponse(data=inst, message="Institution created successfully.")


@router.get("/institutions", response_model=APIResponse[List[Institution]], tags=["Faculties & Institutional Structure"])
def list_institutions(service: InstitutionalService = Depends(get_service)):
    return APIResponse(data=service.list_institutions())


# ---- Schools & Faculties (both /schools and /faculties supported seamlessly) ----

@router.post("/schools", response_model=APIResponse[Faculty], status_code=status.HTTP_201_CREATED, tags=["Faculties & Institutional Structure"])
@router.post("/faculties", response_model=APIResponse[Faculty], status_code=status.HTTP_201_CREATED, tags=["Faculties & Institutional Structure"])
def create_school_or_faculty(payload: FacultyCreate, service: InstitutionalService = Depends(get_service)):
    faculty = service.create_faculty(**payload.model_dump())
    return APIResponse(data=faculty, message=f"{faculty.unit_type.value.title()} created successfully.")


@router.get("/schools", response_model=APIResponse[List[Faculty]], tags=["Faculties & Institutional Structure"])
@router.get("/faculties", response_model=APIResponse[List[Faculty]], tags=["Faculties & Institutional Structure"])
def list_schools_or_faculties(
    institution_id: Optional[str] = Query(None),
    service: InstitutionalService = Depends(get_service),
):
    return APIResponse(data=service.list_faculties(institution_id=institution_id))


# ---- Departments ----

@router.post("/departments", response_model=APIResponse[Department], status_code=status.HTTP_201_CREATED, tags=["Departments"])
def create_department(payload: DepartmentCreate, service: InstitutionalService = Depends(get_service)):
    dept = service.create_department(**payload.model_dump())
    return APIResponse(data=dept, message="Department created successfully.")


@router.get("/departments", response_model=APIResponse[List[Department]], tags=["Departments"])
def list_departments(
    faculty_id: Optional[str] = Query(None),
    service: InstitutionalService = Depends(get_service),
):
    return APIResponse(data=service.list_departments(faculty_id=faculty_id))


# ---- Programmes ----

@router.post("/programmes", response_model=APIResponse[Programme], status_code=status.HTTP_201_CREATED, tags=["Academic Programmes"])
def create_programme(payload: ProgrammeCreate, service: InstitutionalService = Depends(get_service)):
    prog = service.create_programme(**payload.model_dump())
    return APIResponse(data=prog, message="Programme created successfully.")


@router.get("/programmes", response_model=APIResponse[List[Programme]], tags=["Academic Programmes"])
def list_programmes(
    department_id: Optional[str] = Query(None),
    service: InstitutionalService = Depends(get_service),
):
    return APIResponse(data=service.list_programmes(department_id=department_id))


@router.get("/programmes/{programme_id}", response_model=APIResponse[Programme], tags=["Academic Programmes"])
def get_programme(programme_id: str, service: InstitutionalService = Depends(get_service)):
    return APIResponse(data=service.get_programme(programme_id))


@router.patch("/programmes/{programme_id}/regulations", response_model=APIResponse[Programme], tags=["Academic Programmes"])
def update_programme_regulations(
    programme_id: str,
    payload: ProgrammeRegulationsUpdate,
    service: InstitutionalService = Depends(get_service),
):
    prog = service.update_programme_regulations(programme_id, payload.programme_regulations)
    return APIResponse(data=prog, message="Programme regulations updated.")
