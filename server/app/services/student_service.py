"""Student management service handling admissions, profiles, status transitions, and administrative holds."""

from datetime import date
from typing import List, Optional
from app.core.constants import Gender, StudentStatus
from app.core.exceptions import (
    BusinessRuleViolationError,
    DuplicateEntityError,
    EntityNotFoundError,
)
from app.models.student import Student
from app.repositories.container import RepositoryContainer
from app.services.audit_service import AuditService


class StudentService:
    """Manages student admission, lifecycle status, study year tracking, and administrative holds."""

    def __init__(self, container: RepositoryContainer):
        self.container = container
        self.audit = AuditService(container)

    def create_student(
        self,
        registration_number: str,
        first_name: str,
        last_name: str,
        gender: Gender,
        date_of_birth: date,
        email: str,
        admission_date: date,
        admission_year: int,
        programme_id: str,
        middle_name: Optional[str] = None,
        phone_number: Optional[str] = None,
        current_study_year: int = 1,
    ) -> Student:
        reg_no = registration_number.strip().upper()
        if self.container.students.get_by_reg_number(reg_no):
            raise DuplicateEntityError("Student", "registration_number", reg_no)

        cleaned_email = email.strip().lower()
        if self.container.students.get_by_email(cleaned_email):
            raise DuplicateEntityError("Student", "email", cleaned_email)

        programme = self.container.programmes.get(programme_id)
        if not programme:
            raise EntityNotFoundError("Programme", programme_id)

        if current_study_year < 1 or current_study_year > programme.study_duration:
            raise BusinessRuleViolationError(
                f"Initial study year ({current_study_year}) must be between 1 and programme duration ({programme.study_duration})."
            )

        student = Student(
            registration_number=reg_no,
            first_name=first_name.strip(),
            middle_name=middle_name.strip() if middle_name else None,
            last_name=last_name.strip(),
            gender=gender,
            date_of_birth=date_of_birth,
            email=cleaned_email,
            phone_number=phone_number,
            admission_date=admission_date,
            admission_year=admission_year,
            programme_id=programme_id,
            current_study_year=current_study_year,
            student_status=StudentStatus.ACTIVE,
        )
        saved = self.container.students.add(student)
        self.audit.record(
            "STUDENT_ADMITTED",
            "Student",
            saved.id,
            f"Admitted student {saved.full_name} ({saved.registration_number}) into {programme.programme_code}",
            details={"programme_id": programme_id, "study_year": current_study_year},
        )
        return saved

    def get_student(self, student_id: str) -> Student:
        student = self.container.students.get(student_id)
        if not student:
            raise EntityNotFoundError("Student", student_id)
        return student

    def delete_student(self, student_id: str, actor: str = "SYSTEM_ADMINISTRATOR") -> Student:
        student = self.get_student(student_id)
        self.container.students.delete(student_id)
        self.audit.record(
            "STUDENT_DELETED",
            "Student",
            student.id,
            f"Deleted student account {student.full_name} ({student.registration_number})",
            actor=actor,
            details={"registration_number": student.registration_number},
        )
        return student

    def list_students(
        self,
        programme_id: Optional[str] = None,
        status: Optional[StudentStatus] = None,
        study_year: Optional[int] = None,
        skip: int = 0,
        limit: int = 100,
    ) -> List[Student]:
        filters = {}
        if programme_id:
            filters["programme_id"] = programme_id
        if status:
            filters["student_status"] = status
        if study_year:
            filters["current_study_year"] = study_year
        return self.container.students.list(filter_by=filters or None, skip=skip, limit=limit)

    def update_student(
        self,
        student_id: str,
        first_name: Optional[str] = None,
        middle_name: Optional[str] = None,
        last_name: Optional[str] = None,
        email: Optional[str] = None,
        phone_number: Optional[str] = None,
        student_status: Optional[StudentStatus] = None,
        actor: str = "REGISTRAR",
    ) -> Student:
        student = self.get_student(student_id)
        old_status = student.student_status

        if email is not None:
            cleaned = email.strip().lower()
            existing = self.container.students.get_by_email(cleaned)
            if existing and existing.id != student.id:
                raise DuplicateEntityError("Student", "email", cleaned)
            student.email = cleaned

        if first_name is not None:
            student.first_name = first_name.strip()
        if middle_name is not None:
            student.middle_name = middle_name.strip() or None
        if last_name is not None:
            student.last_name = last_name.strip()
        if phone_number is not None:
            student.phone_number = phone_number
        if student_status is not None:
            student.student_status = student_status

        updated = self.container.students.update(student)

        if student_status is not None and student_status != old_status:
            self.audit.record(
                "STUDENT_STATUS_CHANGED",
                "Student",
                updated.id,
                f"Changed status of {updated.registration_number} from {old_status.value} to {student_status.value}",
                actor=actor,
                details={"old_status": old_status.value, "new_status": student_status.value},
            )
        return updated

    def add_administrative_hold(self, student_id: str, hold_reason: str, actor: str = "REGISTRAR") -> Student:
        student = self.get_student(student_id)
        reason = hold_reason.strip()
        if reason not in student.administrative_holds:
            student.administrative_holds.append(reason)
            student = self.container.students.update(student)
            self.audit.record(
                "ADMINISTRATIVE_HOLD_ADDED",
                "Student",
                student.id,
                f"Added hold '{reason}' to {student.registration_number}",
                actor=actor,
            )
        return student

    def delete_student(self, student_id: str, actor: str = "SYSTEM_ADMINISTRATOR") -> Student:
        student = self.get_student(student_id)
        self.container.students.delete(student_id)
        self.audit.record(
            "STUDENT_DELETED",
            "Student",
            student.id,
            f"Deleted student account {student.full_name} ({student.registration_number})",
            actor=actor,
            details={"registration_number": student.registration_number},
        )
        return student

    def remove_administrative_hold(self, student_id: str, hold_reason: str, actor: str = "REGISTRAR") -> Student:
        student = self.get_student(student_id)
        reason = hold_reason.strip()
        if reason in student.administrative_holds:
            student.administrative_holds.remove(reason)
            student = self.container.students.update(student)
            self.audit.record(
                "ADMINISTRATIVE_HOLD_REMOVED",
                "Student",
                student.id,
                f"Removed hold '{reason}' from {student.registration_number}",
                actor=actor,
            )
        return student

    def delete_student(self, student_id: str, actor: str = "SYSTEM_ADMINISTRATOR") -> Student:
        student = self.get_student(student_id)
        self.container.students.delete(student_id)
        self.audit.record(
            "STUDENT_DELETED",
            "Student",
            student.id,
            f"Deleted student account {student.full_name} ({student.registration_number})",
            actor=actor,
            details={"registration_number": student.registration_number},
        )
        return student
