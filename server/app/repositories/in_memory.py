"""Thread-safe In-Memory repository implementations of all domain repository contracts.
Serves as the temporary persistence layer, strictly isolated behind repository interfaces.
"""

from datetime import datetime, timezone
import threading
from typing import Any, Dict, Generic, List, Optional, TypeVar
from app.core.constants import RegistrationStatus, ResultStatus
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
from app.repositories.base import (
    AbstractRepository,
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

T = TypeVar("T", bound=BaseEntity)


class InMemoryRepository(AbstractRepository[T], Generic[T]):
    """Thread-safe generic in-memory repository implementing AbstractRepository."""

    def __init__(self):
        self._storage: Dict[str, T] = {}
        self._lock = threading.RLock()

    def get(self, entity_id: str) -> Optional[T]:
        with self._lock:
            entity = self._storage.get(entity_id)
            return entity.model_copy(deep=True) if entity else None

    def list(
        self,
        filter_by: Optional[Dict[str, Any]] = None,
        skip: int = 0,
        limit: int = 100
    ) -> List[T]:
        with self._lock:
            results = list(self._storage.values())
            if filter_by:
                for key, val in filter_by.items():
                    results = [
                        item for item in results
                        if hasattr(item, key) and getattr(item, key) == val
                    ]
            return [item.model_copy(deep=True) for item in results[skip : skip + limit]]

    def add(self, entity: T) -> T:
        with self._lock:
            stored = entity.model_copy(deep=True)
            self._storage[stored.id] = stored
            return stored.model_copy(deep=True)

    def update(self, entity: T) -> T:
        with self._lock:
            if entity.id not in self._storage:
                raise KeyError(f"Entity with ID {entity.id} does not exist in repository.")
            updated = entity.model_copy(deep=True)
            updated.updated_at = datetime.now(timezone.utc)
            self._storage[updated.id] = updated
            return updated.model_copy(deep=True)

    def delete(self, entity_id: str) -> bool:
        with self._lock:
            if entity_id in self._storage:
                del self._storage[entity_id]
                return True
            return False

    def count(self, filter_by: Optional[Dict[str, Any]] = None) -> int:
        with self._lock:
            if not filter_by:
                return len(self._storage)
            return len(self.list(filter_by=filter_by, skip=0, limit=10_000_000))

    def exists(self, entity_id: str) -> bool:
        with self._lock:
            return entity_id in self._storage

    def clear(self) -> None:
        with self._lock:
            self._storage.clear()


class InMemoryInstitutionRepository(InMemoryRepository[Institution], InstitutionRepositoryInterface):
    def get_by_code(self, institution_code: str) -> Optional[Institution]:
        with self._lock:
            cleaned = institution_code.strip().upper()
            for item in self._storage.values():
                if item.institution_code.upper() == cleaned:
                    return item.model_copy(deep=True)
            return None


class InMemoryFacultyRepository(InMemoryRepository[Faculty], FacultyRepositoryInterface):
    def get_by_code(self, faculty_code: str) -> Optional[Faculty]:
        with self._lock:
            for item in self._storage.values():
                if item.faculty_code.upper() == faculty_code.strip().upper():
                    return item.model_copy(deep=True)
            return None

    def get_by_institution(self, institution_id: str) -> List[Faculty]:
        return self.list(filter_by={"institution_id": institution_id})


class InMemoryDepartmentRepository(InMemoryRepository[Department], DepartmentRepositoryInterface):
    def get_by_code(self, department_code: str) -> Optional[Department]:
        with self._lock:
            for item in self._storage.values():
                if item.department_code.upper() == department_code.strip().upper():
                    return item.model_copy(deep=True)
            return None

    def get_by_faculty(self, faculty_id: str) -> List[Department]:
        return self.list(filter_by={"faculty_id": faculty_id})


class InMemoryProgrammeRepository(InMemoryRepository[Programme], ProgrammeRepositoryInterface):
    def get_by_code(self, programme_code: str) -> Optional[Programme]:
        with self._lock:
            for item in self._storage.values():
                if item.programme_code.upper() == programme_code.strip().upper():
                    return item.model_copy(deep=True)
            return None

    def get_by_department(self, department_id: str) -> List[Programme]:
        return self.list(filter_by={"department_id": department_id})


class InMemoryStudentRepository(InMemoryRepository[Student], StudentRepositoryInterface):
    def get_by_reg_number(self, reg_number: str) -> Optional[Student]:
        with self._lock:
            cleaned = reg_number.strip().upper()
            for item in self._storage.values():
                if item.registration_number.upper() == cleaned:
                    return item.model_copy(deep=True)
            return None

    def get_by_email(self, email: str) -> Optional[Student]:
        with self._lock:
            cleaned = email.strip().lower()
            for item in self._storage.values():
                if item.email.lower() == cleaned:
                    return item.model_copy(deep=True)
            return None

    def get_by_programme(self, programme_id: str) -> List[Student]:
        return self.list(filter_by={"programme_id": programme_id})


class InMemoryAcademicYearRepository(InMemoryRepository[AcademicYear], AcademicYearRepositoryInterface):
    def get_by_name(self, name: str) -> Optional[AcademicYear]:
        with self._lock:
            cleaned = name.strip()
            for item in self._storage.values():
                if item.name.lower() == cleaned.lower():
                    return item.model_copy(deep=True)
            return None

    def get_active(self) -> Optional[AcademicYear]:
        with self._lock:
            for item in self._storage.values():
                if getattr(item, "status", None) == "ACTIVE":
                    return item.model_copy(deep=True)
            return None


class InMemorySemesterRepository(InMemoryRepository[Semester], SemesterRepositoryInterface):
    def get_by_year_and_number(self, academic_year_id: str, semester_number: int) -> Optional[Semester]:
        with self._lock:
            for item in self._storage.values():
                if item.academic_year_id == academic_year_id and item.semester_number == semester_number:
                    return item.model_copy(deep=True)
            return None

    def get_by_academic_year(self, academic_year_id: str) -> List[Semester]:
        return self.list(filter_by={"academic_year_id": academic_year_id})


class InMemoryCourseUnitRepository(InMemoryRepository[CourseUnit], CourseUnitRepositoryInterface):
    def get_by_code(self, course_code: str) -> Optional[CourseUnit]:
        with self._lock:
            cleaned = course_code.strip().upper()
            for item in self._storage.values():
                if item.course_code.upper() == cleaned:
                    return item.model_copy(deep=True)
            return None

    def get_by_programme(self, programme_id: str) -> List[CourseUnit]:
        return self.list(filter_by={"programme_id": programme_id})


class InMemoryRegistrationRepository(InMemoryRepository[CourseRegistration], RegistrationRepositoryInterface):
    def get_by_student_course_period(
        self,
        student_id: str,
        course_unit_id: str,
        academic_year_id: str,
        semester_id: str
    ) -> Optional[CourseRegistration]:
        with self._lock:
            for item in self._storage.values():
                if (
                    item.student_id == student_id
                    and item.course_unit_id == course_unit_id
                    and item.academic_year_id == academic_year_id
                    and item.semester_id == semester_id
                    and item.status != RegistrationStatus.CANCELLED
                ):
                    return item.model_copy(deep=True)
            return None

    def get_by_student(self, student_id: str) -> List[CourseRegistration]:
        return self.list(filter_by={"student_id": student_id}, limit=10_000)

    def get_by_period(self, academic_year_id: str, semester_id: str) -> List[CourseRegistration]:
        with self._lock:
            return [
                item.model_copy(deep=True)
                for item in self._storage.values()
                if item.academic_year_id == academic_year_id and item.semester_id == semester_id
            ]


class InMemoryAssessmentRepository(InMemoryRepository[Assessment], AssessmentRepositoryInterface):
    def get_by_registration(self, course_registration_id: str) -> List[Assessment]:
        return self.list(filter_by={"course_registration_id": course_registration_id}, limit=1000)


class InMemoryResultRepository(InMemoryRepository[Result], ResultRepositoryInterface):
    def get_by_registration(self, course_registration_id: str) -> Optional[Result]:
        with self._lock:
            for item in self._storage.values():
                if item.course_registration_id == course_registration_id:
                    return item.model_copy(deep=True)
            return None

    def get_by_student(self, student_id: str, published_only: bool = True) -> List[Result]:
        with self._lock:
            results = list(self._storage.values())
            if published_only:
                results = [r for r in results if r.result_status == ResultStatus.PUBLISHED]
            return [r.model_copy(deep=True) for r in results]


class InMemorySpecialExamRepository(InMemoryRepository[SpecialExamApplication], SpecialExamRepositoryInterface):
    def get_by_student(self, student_id: str) -> List[SpecialExamApplication]:
        return self.list(filter_by={"student_id": student_id}, limit=1000)

    def get_by_registration(self, course_registration_id: str) -> Optional[SpecialExamApplication]:
        with self._lock:
            for item in self._storage.values():
                if item.course_registration_id == course_registration_id:
                    return item.model_copy(deep=True)
            return None


class InMemoryFeeRepository(FeeRepositoryInterface):
    def __init__(self):
        self._structures: Dict[str, FeeStructure] = {}
        self._invoices: Dict[str, FeeInvoice] = {}
        self._lock = threading.RLock()

    def get_structure(self, structure_id: str) -> Optional[FeeStructure]:
        with self._lock:
            item = self._structures.get(structure_id)
            return item.model_copy(deep=True) if item else None

    def list_structures(self, programme_id: Optional[str] = None) -> List[FeeStructure]:
        with self._lock:
            res = list(self._structures.values())
            if programme_id:
                res = [s for s in res if s.programme_id == programme_id]
            return [s.model_copy(deep=True) for s in res]

    def add_structure(self, structure: FeeStructure) -> FeeStructure:
        with self._lock:
            stored = structure.model_copy(deep=True)
            self._structures[stored.id] = stored
            return stored.model_copy(deep=True)

    def get_invoice(self, invoice_id: str) -> Optional[FeeInvoice]:
        with self._lock:
            item = self._invoices.get(invoice_id)
            return item.model_copy(deep=True) if item else None

    def get_invoice_by_number(self, invoice_number: str) -> Optional[FeeInvoice]:
        with self._lock:
            for inv in self._invoices.values():
                if inv.invoice_number.upper() == invoice_number.strip().upper():
                    return inv.model_copy(deep=True)
            return None

    def list_invoices_by_student(self, student_id: str) -> List[FeeInvoice]:
        with self._lock:
            return [
                inv.model_copy(deep=True)
                for inv in self._invoices.values()
                if inv.student_id == student_id
            ]

    def list_all_invoices(self) -> List[FeeInvoice]:
        with self._lock:
            return [inv.model_copy(deep=True) for inv in self._invoices.values()]

    def add_invoice(self, invoice: FeeInvoice) -> FeeInvoice:
        with self._lock:
            stored = invoice.model_copy(deep=True)
            self._invoices[stored.id] = stored
            return stored.model_copy(deep=True)

    def update_invoice(self, invoice: FeeInvoice) -> FeeInvoice:
        with self._lock:
            if invoice.id not in self._invoices:
                raise KeyError(f"Fee invoice with ID {invoice.id} not found.")
            updated = invoice.model_copy(deep=True)
            updated.updated_at = datetime.now(timezone.utc)
            self._invoices[updated.id] = updated
            return updated.model_copy(deep=True)

    def clear(self) -> None:
        with self._lock:
            self._structures.clear()
            self._invoices.clear()


class InMemoryPaymentRepository(InMemoryRepository[Payment], PaymentRepositoryInterface):
    def get_by_reference(self, transaction_reference: str) -> Optional[Payment]:
        with self._lock:
            cleaned = transaction_reference.strip().upper()
            for item in self._storage.values():
                if item.transaction_reference.upper() == cleaned:
                    return item.model_copy(deep=True)
            return None

    def get_by_invoice(self, invoice_id: str) -> List[Payment]:
        return self.list(filter_by={"invoice_id": invoice_id}, limit=1000)

    def get_by_student(self, student_id: str) -> List[Payment]:
        return self.list(filter_by={"student_id": student_id}, limit=1000)


class InMemoryProgressionRepository(InMemoryRepository[ProgressionDecision], ProgressionRepositoryInterface):
    def get_by_student(self, student_id: str) -> List[ProgressionDecision]:
        return self.list(filter_by={"student_id": student_id}, limit=1000)

    def get_latest_by_student(self, student_id: str) -> Optional[ProgressionDecision]:
        with self._lock:
            student_decisions = [
                d for d in self._storage.values() if d.student_id == student_id
            ]
            if not student_decisions:
                return None
            student_decisions.sort(key=lambda d: d.decision_date, reverse=True)
            return student_decisions[0].model_copy(deep=True)


class InMemoryGraduationRepository(InMemoryRepository[GraduationAuditRecord], GraduationRepositoryInterface):
    def get_by_student(self, student_id: str) -> Optional[GraduationAuditRecord]:
        with self._lock:
            records = [item for item in self._storage.values() if item.student_id == student_id]
            if not records:
                return None
            records.sort(key=lambda r: r.audited_at, reverse=True)
            return records[0].model_copy(deep=True)

    def list_eligible(self) -> List[GraduationAuditRecord]:
        return self.list(filter_by={"eligibility_status": "ELIGIBLE"}, limit=10_000)


class InMemoryAuditLogRepository(InMemoryRepository[AuditLog], AuditLogRepositoryInterface):
    def get_recent(self, limit: int = 50, entity_type: Optional[str] = None) -> List[AuditLog]:
        with self._lock:
            logs = list(self._storage.values())
            if entity_type:
                logs = [l for l in logs if l.entity_type.lower() == entity_type.lower()]
            logs.sort(key=lambda l: l.event_timestamp, reverse=True)
            return [l.model_copy(deep=True) for l in logs[:limit]]
