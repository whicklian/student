"""Academic calendar & curriculum service: Academic Years, Semesters, and Course Units."""

from datetime import date
from typing import List, Optional
from app.core.constants import AcademicPeriodStatus
from app.core.exceptions import (
    BusinessRuleViolationError,
    DuplicateEntityError,
    EntityNotFoundError,
)
from app.models.academic_year import AcademicYear
from app.models.course_unit import CourseUnit
from app.models.semester import Semester
from app.repositories.container import RepositoryContainer
from app.services.audit_service import AuditService


class AcademicCalendarService:
    """Manages academic years, semesters, and programme course units."""

    def __init__(self, container: RepositoryContainer):
        self.container = container
        self.audit = AuditService(container)

    # ---- Academic Year ----

    def create_academic_year(
        self,
        name: str,
        start_date: date,
        end_date: date,
        status: AcademicPeriodStatus = AcademicPeriodStatus.ACTIVE,
    ) -> AcademicYear:
        cleaned = name.strip()
        if self.container.academic_years.get_by_name(cleaned):
            raise DuplicateEntityError("AcademicYear", "name", cleaned)
        if end_date <= start_date:
            raise BusinessRuleViolationError("Academic year end_date must be after start_date.")

        ay = AcademicYear(name=cleaned, start_date=start_date, end_date=end_date, status=status)
        saved = self.container.academic_years.add(ay)
        self.audit.record("ACADEMIC_YEAR_CREATED", "AcademicYear", saved.id, f"Created academic year {saved.name}")
        return saved

    def list_academic_years(self) -> List[AcademicYear]:
        return self.container.academic_years.list(limit=1000)

    def get_academic_year(self, academic_year_id: str) -> AcademicYear:
        ay = self.container.academic_years.get(academic_year_id)
        if not ay:
            raise EntityNotFoundError("AcademicYear", academic_year_id)
        return ay

    # ---- Semester ----

    def create_semester(
        self,
        academic_year_id: str,
        semester_number: int,
        start_date: date,
        end_date: date,
        status: AcademicPeriodStatus = AcademicPeriodStatus.ACTIVE,
    ) -> Semester:
        ay = self.get_academic_year(academic_year_id)
        if self.container.semesters.get_by_year_and_number(academic_year_id, semester_number):
            raise DuplicateEntityError("Semester", "semester_number", f"{ay.name} Semester {semester_number}")
        if end_date <= start_date:
            raise BusinessRuleViolationError("Semester end_date must be after start_date.")

        sem = Semester(
            academic_year_id=academic_year_id,
            semester_number=semester_number,
            start_date=start_date,
            end_date=end_date,
            status=status,
        )
        saved = self.container.semesters.add(sem)
        self.audit.record(
            "SEMESTER_CREATED",
            "Semester",
            saved.id,
            f"Created Semester {saved.semester_number} for Academic Year {ay.name}",
        )
        return saved

    def list_semesters(self, academic_year_id: Optional[str] = None) -> List[Semester]:
        if academic_year_id:
            return self.container.semesters.get_by_academic_year(academic_year_id)
        return self.container.semesters.list(limit=1000)

    def get_semester(self, semester_id: str) -> Semester:
        sem = self.container.semesters.get(semester_id)
        if not sem:
            raise EntityNotFoundError("Semester", semester_id)
        return sem

    # ---- Course Unit ----

    def create_course_unit(
        self,
        course_code: str,
        course_name: str,
        credit_units: int,
        programme_id: str,
        study_year: int,
        semester_designation: int,
        is_core: bool = True,
        description: Optional[str] = None,
    ) -> CourseUnit:
        code = course_code.strip().upper()
        if self.container.course_units.get_by_code(code):
            raise DuplicateEntityError("CourseUnit", "course_code", code)

        programme = self.container.programmes.get(programme_id)
        if not programme:
            raise EntityNotFoundError("Programme", programme_id)

        if study_year < 1 or study_year > programme.study_duration:
            raise BusinessRuleViolationError(
                f"Course study_year ({study_year}) exceeds programme duration ({programme.study_duration})."
            )

        unit = CourseUnit(
            course_code=code,
            course_name=course_name.strip(),
            description=description,
            credit_units=credit_units,
            programme_id=programme_id,
            study_year=study_year,
            semester_designation=semester_designation,
            is_core=is_core,
        )
        saved = self.container.course_units.add(unit)
        self.audit.record(
            "COURSE_UNIT_CREATED",
            "CourseUnit",
            saved.id,
            f"Created course {saved.course_code}: {saved.course_name} ({saved.credit_units} CU, Year {saved.study_year} Sem {saved.semester_designation})",
        )
        return saved

    def list_course_units(
        self,
        programme_id: Optional[str] = None,
        study_year: Optional[int] = None,
        semester_designation: Optional[int] = None,
    ) -> List[CourseUnit]:
        filters = {}
        if programme_id:
            filters["programme_id"] = programme_id
        if study_year:
            filters["study_year"] = study_year
        if semester_designation:
            filters["semester_designation"] = semester_designation
        return self.container.course_units.list(filter_by=filters or None, limit=1000)

    def get_course_unit(self, course_unit_id: str) -> CourseUnit:
        unit = self.container.course_units.get(course_unit_id)
        if not unit:
            raise EntityNotFoundError("CourseUnit", course_unit_id)
        return unit
