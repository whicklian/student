"""Institutional structure service: Institutions, Schools/Faculties, Departments, and Programmes."""

from typing import Any, Dict, List, Optional
from app.core.constants import AcademicUnitType, AwardType, EntityStatus
from app.core.exceptions import (
    BusinessRuleViolationError,
    DuplicateEntityError,
    EntityNotFoundError,
)
from app.models.department import Department
from app.models.faculty import Faculty
from app.models.institution import Institution
from app.models.programme import Programme
from app.repositories.container import RepositoryContainer
from app.services.audit_service import AuditService


class InstitutionalService:
    """Manages university institutional hierarchy: Institution -> School/Faculty -> Department -> Programme."""

    def __init__(self, container: RepositoryContainer):
        self.container = container
        self.audit = AuditService(container)

    # ---- Institution ----

    def create_institution(
        self,
        institution_code: str,
        institution_name: str,
        motto: Optional[str] = None,
        address: Optional[str] = None,
        email: Optional[str] = None,
        website: Optional[str] = None,
    ) -> Institution:
        code = institution_code.strip().upper()
        if self.container.institutions.get_by_code(code):
            raise DuplicateEntityError("Institution", "institution_code", code)
        inst = Institution(
            institution_code=code,
            institution_name=institution_name.strip(),
            motto=motto,
            address=address,
            email=email,
            website=website,
        )
        saved = self.container.institutions.add(inst)
        self.audit.record("INSTITUTION_CREATED", "Institution", saved.id, f"Created institution {saved.institution_name} ({saved.institution_code})")
        return saved

    def list_institutions(self) -> List[Institution]:
        return self.container.institutions.list(limit=1000)

    def get_institution(self, institution_id: str) -> Institution:
        inst = self.container.institutions.get(institution_id)
        if not inst:
            raise EntityNotFoundError("Institution", institution_id)
        return inst

    # ---- School / Faculty ----

    def create_faculty(
        self,
        faculty_code: str,
        faculty_name: str,
        institution_id: Optional[str] = None,
        unit_type: AcademicUnitType = AcademicUnitType.SCHOOL,
        dean_name: Optional[str] = None,
        description: Optional[str] = None,
    ) -> Faculty:
        code = faculty_code.strip().upper()
        if self.container.faculties.get_by_code(code):
            raise DuplicateEntityError("School/Faculty", "faculty_code", code)
        if institution_id and not self.container.institutions.exists(institution_id):
            raise EntityNotFoundError("Institution", institution_id)

        faculty = Faculty(
            faculty_code=code,
            faculty_name=faculty_name.strip(),
            institution_id=institution_id,
            unit_type=unit_type,
            dean_name=dean_name,
            description=description,
        )
        saved = self.container.faculties.add(faculty)
        self.audit.record(
            "SCHOOL_CREATED",
            "Faculty",
            saved.id,
            f"Created {saved.unit_type.value} {saved.faculty_name} ({saved.faculty_code})",
        )
        return saved

    def list_faculties(self, institution_id: Optional[str] = None) -> List[Faculty]:
        if institution_id:
            return self.container.faculties.get_by_institution(institution_id)
        return self.container.faculties.list(limit=1000)

    def get_faculty(self, faculty_id: str) -> Faculty:
        faculty = self.container.faculties.get(faculty_id)
        if not faculty:
            raise EntityNotFoundError("School/Faculty", faculty_id)
        return faculty

    # ---- Department ----

    def create_department(
        self,
        department_code: str,
        department_name: str,
        faculty_id: str,
        description: Optional[str] = None,
    ) -> Department:
        code = department_code.strip().upper()
        if self.container.departments.get_by_code(code):
            raise DuplicateEntityError("Department", "department_code", code)
        if not self.container.faculties.exists(faculty_id):
            raise EntityNotFoundError("School/Faculty", faculty_id)

        dept = Department(
            department_code=code,
            department_name=department_name.strip(),
            faculty_id=faculty_id,
            description=description,
        )
        saved = self.container.departments.add(dept)
        self.audit.record("DEPARTMENT_CREATED", "Department", saved.id, f"Created department {saved.department_name} ({saved.department_code})")
        return saved

    def list_departments(self, faculty_id: Optional[str] = None) -> List[Department]:
        if faculty_id:
            return self.container.departments.get_by_faculty(faculty_id)
        return self.container.departments.list(limit=1000)

    def get_department(self, department_id: str) -> Department:
        dept = self.container.departments.get(department_id)
        if not dept:
            raise EntityNotFoundError("Department", department_id)
        return dept

    # ---- Programme ----

    def create_programme(
        self,
        programme_code: str,
        programme_name: str,
        department_id: str,
        award_type: AwardType,
        study_duration: int,
        required_credit_units: int,
        programme_regulations: Optional[Dict[str, Any]] = None,
    ) -> Programme:
        code = programme_code.strip().upper()
        if self.container.programmes.get_by_code(code):
            raise DuplicateEntityError("Programme", "programme_code", code)
        if not self.container.departments.exists(department_id):
            raise EntityNotFoundError("Department", department_id)
        if study_duration < 1 or study_duration > 7:
            raise BusinessRuleViolationError("Study duration must be between 1 and 7 academic years.")
        if required_credit_units < 1:
            raise BusinessRuleViolationError("Required credit units must be positive.")

        programme = Programme(
            programme_code=code,
            programme_name=programme_name.strip(),
            department_id=department_id,
            award_type=award_type,
            study_duration=study_duration,
            required_credit_units=required_credit_units,
            programme_regulations=programme_regulations or {},
        )
        saved = self.container.programmes.add(programme)
        self.audit.record("PROGRAMME_CREATED", "Programme", saved.id, f"Created programme {saved.programme_name} ({saved.programme_code})")
        return saved

    def update_programme_regulations(self, programme_id: str, regulations: Dict[str, Any]) -> Programme:
        prog = self.get_programme(programme_id)
        merged = {**prog.programme_regulations, **regulations}
        prog.programme_regulations = merged
        updated = self.container.programmes.update(prog)
        self.audit.record("PROGRAMME_REGULATIONS_UPDATED", "Programme", updated.id, f"Updated regulations for {updated.programme_code}")
        return updated

    def list_programmes(self, department_id: Optional[str] = None) -> List[Programme]:
        if department_id:
            return self.container.programmes.get_by_department(department_id)
        return self.container.programmes.list(limit=1000)

    def get_programme(self, programme_id: str) -> Programme:
        prog = self.container.programmes.get(programme_id)
        if not prog:
            raise EntityNotFoundError("Programme", programme_id)
        return prog
