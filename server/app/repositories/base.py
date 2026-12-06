"""Repository abstraction contracts and interfaces.
Enables swapping in-memory persistence for Supabase PostgreSQL without modifying business logic.
"""

from abc import ABC, abstractmethod
from typing import Any, Dict, Generic, List, Optional, TypeVar
from app.models.academic_year import AcademicYear
from app.models.assessment import Assessment
from app.models.audit import AuditLog
from app.models.base import BaseEntity
from app.models.course_unit import CourseUnit
from app.models.department import Department
from app.models.exam import SpecialExamApplication
from app.models.faculty import Faculty
from app.models.fee import FeeInvoice, FeeStructure
from app.models.graduation import GraduationAuditRecord
from app.models.institution import Institution
from app.models.payment import Payment
from app.models.programme import Programme
from app.models.progression import ProgressionDecision
from app.models.registration import CourseRegistration
from app.models.result import Result
from app.models.semester import Semester
from app.models.student import Student

T = TypeVar("T", bound=BaseEntity)


class AbstractRepository(ABC, Generic[T]):
    """Generic repository interface defining CRUD and query capabilities."""

    @abstractmethod
    def get(self, entity_id: str) -> Optional[T]:
        pass

    @abstractmethod
    def list(
        self,
        filter_by: Optional[Dict[str, Any]] = None,
        skip: int = 0,
        limit: int = 100
    ) -> List[T]:
        pass

    @abstractmethod
    def add(self, entity: T) -> T:
        pass

    @abstractmethod
    def update(self, entity: T) -> T:
        pass

    @abstractmethod
    def delete(self, entity_id: str) -> bool:
        pass

    @abstractmethod
    def count(self, filter_by: Optional[Dict[str, Any]] = None) -> int:
        pass

    @abstractmethod
    def exists(self, entity_id: str) -> bool:
        pass


class InstitutionRepositoryInterface(AbstractRepository[Institution], ABC):
    @abstractmethod
    def get_by_code(self, institution_code: str) -> Optional[Institution]:
        pass


class FacultyRepositoryInterface(AbstractRepository[Faculty], ABC):
    @abstractmethod
    def get_by_code(self, faculty_code: str) -> Optional[Faculty]:
        pass

    @abstractmethod
    def get_by_institution(self, institution_id: str) -> List[Faculty]:
        pass


class DepartmentRepositoryInterface(AbstractRepository[Department], ABC):
    @abstractmethod
    def get_by_code(self, department_code: str) -> Optional[Department]:
        pass

    @abstractmethod
    def get_by_faculty(self, faculty_id: str) -> List[Department]:
        pass


class ProgrammeRepositoryInterface(AbstractRepository[Programme], ABC):
    @abstractmethod
    def get_by_code(self, programme_code: str) -> Optional[Programme]:
        pass

    @abstractmethod
    def get_by_department(self, department_id: str) -> List[Programme]:
        pass


class StudentRepositoryInterface(AbstractRepository[Student], ABC):
    @abstractmethod
    def get_by_reg_number(self, reg_number: str) -> Optional[Student]:
        pass

    @abstractmethod
    def get_by_email(self, email: str) -> Optional[Student]:
        pass

    @abstractmethod
    def get_by_programme(self, programme_id: str) -> List[Student]:
        pass


class AcademicYearRepositoryInterface(AbstractRepository[AcademicYear], ABC):
    @abstractmethod
    def get_by_name(self, name: str) -> Optional[AcademicYear]:
        pass

    @abstractmethod
    def get_active(self) -> Optional[AcademicYear]:
        pass


class SemesterRepositoryInterface(AbstractRepository[Semester], ABC):
    @abstractmethod
    def get_by_year_and_number(self, academic_year_id: str, semester_number: int) -> Optional[Semester]:
        pass

    @abstractmethod
    def get_by_academic_year(self, academic_year_id: str) -> List[Semester]:
        pass


class CourseUnitRepositoryInterface(AbstractRepository[CourseUnit], ABC):
    @abstractmethod
    def get_by_code(self, course_code: str) -> Optional[CourseUnit]:
        pass

    @abstractmethod
    def get_by_programme(self, programme_id: str) -> List[CourseUnit]:
        pass


class RegistrationRepositoryInterface(AbstractRepository[CourseRegistration], ABC):
    @abstractmethod
    def get_by_student_course_period(
        self,
        student_id: str,
        course_unit_id: str,
        academic_year_id: str,
        semester_id: str
    ) -> Optional[CourseRegistration]:
        pass

    @abstractmethod
    def get_by_student(self, student_id: str) -> List[CourseRegistration]:
        pass

    @abstractmethod
    def get_by_period(self, academic_year_id: str, semester_id: str) -> List[CourseRegistration]:
        pass


class AssessmentRepositoryInterface(AbstractRepository[Assessment], ABC):
    @abstractmethod
    def get_by_registration(self, course_registration_id: str) -> List[Assessment]:
        pass


class ResultRepositoryInterface(AbstractRepository[Result], ABC):
    @abstractmethod
    def get_by_registration(self, course_registration_id: str) -> Optional[Result]:
        pass

    @abstractmethod
    def get_by_student(self, student_id: str, published_only: bool = True) -> List[Result]:
        pass


class SpecialExamRepositoryInterface(AbstractRepository[SpecialExamApplication], ABC):
    @abstractmethod
    def get_by_student(self, student_id: str) -> List[SpecialExamApplication]:
        pass

    @abstractmethod
    def get_by_registration(self, course_registration_id: str) -> Optional[SpecialExamApplication]:
        pass


class FeeRepositoryInterface(ABC):
    @abstractmethod
    def get_structure(self, structure_id: str) -> Optional[FeeStructure]:
        pass

    @abstractmethod
    def list_structures(self, programme_id: Optional[str] = None) -> List[FeeStructure]:
        pass

    @abstractmethod
    def add_structure(self, structure: FeeStructure) -> FeeStructure:
        pass

    @abstractmethod
    def get_invoice(self, invoice_id: str) -> Optional[FeeInvoice]:
        pass

    @abstractmethod
    def get_invoice_by_number(self, invoice_number: str) -> Optional[FeeInvoice]:
        pass

    @abstractmethod
    def list_invoices_by_student(self, student_id: str) -> List[FeeInvoice]:
        pass

    @abstractmethod
    def list_all_invoices(self) -> List[FeeInvoice]:
        pass

    @abstractmethod
    def add_invoice(self, invoice: FeeInvoice) -> FeeInvoice:
        pass

    @abstractmethod
    def update_invoice(self, invoice: FeeInvoice) -> FeeInvoice:
        pass


class PaymentRepositoryInterface(AbstractRepository[Payment], ABC):
    @abstractmethod
    def get_by_reference(self, transaction_reference: str) -> Optional[Payment]:
        pass

    @abstractmethod
    def get_by_invoice(self, invoice_id: str) -> List[Payment]:
        pass

    @abstractmethod
    def get_by_student(self, student_id: str) -> List[Payment]:
        pass


class ProgressionRepositoryInterface(AbstractRepository[ProgressionDecision], ABC):
    @abstractmethod
    def get_by_student(self, student_id: str) -> List[ProgressionDecision]:
        pass

    @abstractmethod
    def get_latest_by_student(self, student_id: str) -> Optional[ProgressionDecision]:
        pass


class GraduationRepositoryInterface(AbstractRepository[GraduationAuditRecord], ABC):
    @abstractmethod
    def get_by_student(self, student_id: str) -> Optional[GraduationAuditRecord]:
        pass

    @abstractmethod
    def list_eligible(self) -> List[GraduationAuditRecord]:
        pass


class AuditLogRepositoryInterface(AbstractRepository[AuditLog], ABC):
    @abstractmethod
    def get_recent(self, limit: int = 50, entity_type: Optional[str] = None) -> List[AuditLog]:
        pass
