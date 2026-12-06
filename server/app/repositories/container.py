"""Repository Container providing dependency injection for data access.
Abstracts the storage engine so future Supabase PostgreSQL repositories can be configured centrally.
"""

from app.core.events import event_bus
from app.repositories.base import (
    AcademicYearRepositoryInterface,
    AssessmentRepositoryInterface,
    AuditLogRepositoryInterface,
    CourseUnitRepositoryInterface,
    DepartmentRepositoryInterface,
    FacultyRepositoryInterface,
    FeeRepositoryInterface,
    GraduationRepositoryInterface,
    InstitutionRepositoryInterface,
    PaymentRepositoryInterface,
    ProgrammeRepositoryInterface,
    ProgressionRepositoryInterface,
    RegistrationRepositoryInterface,
    ResultRepositoryInterface,
    SemesterRepositoryInterface,
    SpecialExamRepositoryInterface,
    StudentRepositoryInterface,
)
from app.repositories.in_memory import (
    InMemoryAcademicYearRepository,
    InMemoryAssessmentRepository,
    InMemoryAuditLogRepository,
    InMemoryCourseUnitRepository,
    InMemoryDepartmentRepository,
    InMemoryFacultyRepository,
    InMemoryFeeRepository,
    InMemoryGraduationRepository,
    InMemoryInstitutionRepository,
    InMemoryPaymentRepository,
    InMemoryProgrammeRepository,
    InMemoryProgressionRepository,
    InMemoryRegistrationRepository,
    InMemoryResultRepository,
    InMemorySemesterRepository,
    InMemorySpecialExamRepository,
    InMemoryStudentRepository,
)


class RepositoryContainer:
    """Singleton container managing active repository instances across the application."""

    def __init__(self):
        self.institutions: InstitutionRepositoryInterface = InMemoryInstitutionRepository()
        self.faculties: FacultyRepositoryInterface = InMemoryFacultyRepository()
        self.departments: DepartmentRepositoryInterface = InMemoryDepartmentRepository()
        self.programmes: ProgrammeRepositoryInterface = InMemoryProgrammeRepository()
        self.students: StudentRepositoryInterface = InMemoryStudentRepository()
        self.academic_years: AcademicYearRepositoryInterface = InMemoryAcademicYearRepository()
        self.semesters: SemesterRepositoryInterface = InMemorySemesterRepository()
        self.course_units: CourseUnitRepositoryInterface = InMemoryCourseUnitRepository()
        self.registrations: RegistrationRepositoryInterface = InMemoryRegistrationRepository()
        self.assessments: AssessmentRepositoryInterface = InMemoryAssessmentRepository()
        self.results: ResultRepositoryInterface = InMemoryResultRepository()
        self.special_exams: SpecialExamRepositoryInterface = InMemorySpecialExamRepository()
        self.fees: FeeRepositoryInterface = InMemoryFeeRepository()
        self.payments: PaymentRepositoryInterface = InMemoryPaymentRepository()
        self.progressions: ProgressionRepositoryInterface = InMemoryProgressionRepository()
        self.graduations: GraduationRepositoryInterface = InMemoryGraduationRepository()
        self.audit_logs: AuditLogRepositoryInterface = InMemoryAuditLogRepository()

    def reset_all(self) -> None:
        """Helper to clear all repositories during test cycles."""
        for repo in [
            self.institutions,
            self.faculties,
            self.departments,
            self.programmes,
            self.students,
            self.academic_years,
            self.semesters,
            self.course_units,
            self.registrations,
            self.assessments,
            self.results,
            self.special_exams,
            self.payments,
            self.progressions,
            self.graduations,
            self.audit_logs,
        ]:
            if hasattr(repo, "clear"):
                repo.clear()
        if hasattr(self.fees, "clear"):
            self.fees.clear()
        event_bus.clear()


container = RepositoryContainer()


def get_container() -> RepositoryContainer:
    """FastAPI dependency provider for repository container."""
    return container
