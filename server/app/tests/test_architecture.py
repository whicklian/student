"""Automated architectural tests verifying error handling, models, Decimal handling, and repository contracts."""

from datetime import date, datetime, timezone
from decimal import Decimal
import pytest
from fastapi import APIRouter
from app.core.constants import (
    AcademicPeriodStatus,
    AssessmentType,
    AwardType,
    EntityStatus,
    FeeCategory,
    Gender,
    GraduationEligibilityStatus,
    PaymentMethod,
    PaymentStatus,
    ProgressionOutcome,
    RegistrationStatus,
    ResultStatus,
    StudentStatus,
)
from app.core.exceptions import (
    AcademicRegulationError,
    BusinessRuleViolationError,
    DuplicateEntityError,
    EntityNotFoundError,
    FinancialClearanceError,
)
from app.models.academic_year import AcademicYear
from app.models.assessment import Assessment
from app.models.course_unit import CourseUnit
from app.models.department import Department
from app.models.faculty import Faculty
from app.models.fee import FeeInvoice, FeeItem, FeeStructure
from app.models.graduation import GraduationAuditRecord
from app.models.payment import Payment
from app.models.programme import Programme
from app.models.progression import ProgressionDecision
from app.models.registration import CourseRegistration
from app.models.result import Result
from app.models.semester import Semester
from app.models.student import Student
from app.repositories.container import container
from app.repositories.in_memory import InMemoryStudentRepository


def test_custom_domain_exceptions():
    """Verify domain exception attributes and status codes."""
    exc_not_found = EntityNotFoundError("Student", "STD-001")
    assert exc_not_found.status_code == 404
    assert exc_not_found.error_code == "STUDENT_NOT_FOUND"

    exc_dup = DuplicateEntityError("Student", "registration_number", "REG/2026/001")
    assert exc_dup.status_code == 409
    assert exc_dup.error_code == "DUPLICATE_STUDENT_REGISTRATION_NUMBER"

    exc_biz = BusinessRuleViolationError("Cannot register for more than 30 credit units.")
    assert exc_biz.status_code == 422
    assert exc_biz.error_code == "BUSINESS_RULE_VIOLATION"

    exc_reg = AcademicRegulationError("Prerequisite CS101 not met.", rule_name="PREREQUISITE")
    assert exc_reg.status_code == 422
    assert exc_reg.error_code == "ACADEMIC_REGULATION_PREREQUISITE"

    exc_fin = FinancialClearanceError("Outstanding balance must be zero.")
    assert exc_fin.status_code == 402


def test_all_domain_models_creation():
    """Verify clean instantiation and field assignments across all institutional domain models."""
    faculty = Faculty(
        faculty_code="FST",
        faculty_name="Faculty of Science and Technology",
        description="Core STEM Faculty",
    )
    assert faculty.faculty_code == "FST"
    assert faculty.status == EntityStatus.ACTIVE

    department = Department(
        department_code="CS",
        department_name="Department of Computer Science",
        faculty_id=faculty.id,
    )
    assert department.department_code == "CS"
    assert department.faculty_id == faculty.id

    programme = Programme(
        programme_code="BCS",
        programme_name="Bachelor of Computer Science",
        department_id=department.id,
        award_type=AwardType.BACHELORS,
        study_duration=3,
        required_credit_units=120,
        programme_regulations={"pass_mark": 50.0},
    )
    assert programme.study_duration == 3
    assert programme.required_credit_units == 120

    academic_year = AcademicYear(
        name="2025/2026",
        start_date=date(2025, 8, 1),
        end_date=date(2026, 7, 31),
        status=AcademicPeriodStatus.ACTIVE,
    )
    assert academic_year.status == AcademicPeriodStatus.ACTIVE

    semester = Semester(
        academic_year_id=academic_year.id,
        semester_number=1,
        start_date=date(2025, 8, 15),
        end_date=date(2025, 12, 20),
        status=AcademicPeriodStatus.ACTIVE,
    )
    assert semester.semester_number == 1

    course = CourseUnit(
        course_code="CS101",
        course_name="Introduction to Computer Science",
        credit_units=4,
        programme_id=programme.id,
        study_year=1,
        semester_designation=1,
        is_core=True,
    )
    assert course.credit_units == 4

    student = Student(
        registration_number="REG/2026/001",
        first_name="Alice",
        middle_name="Mary",
        last_name="Smith",
        gender=Gender.FEMALE,
        date_of_birth=date(2003, 5, 14),
        email="alice.smith@university.ac.ug",
        admission_date=date(2023, 8, 15),
        admission_year=2023,
        programme_id=programme.id,
        current_study_year=2,
        student_status=StudentStatus.ACTIVE,
    )
    assert student.full_name == "Alice Mary Smith"

    registration = CourseRegistration(
        student_id=student.id,
        course_unit_id=course.id,
        academic_year_id=academic_year.id,
        semester_id=semester.id,
        status=RegistrationStatus.REGISTERED,
    )
    assert registration.status == RegistrationStatus.REGISTERED

    assessment = Assessment(
        course_registration_id=registration.id,
        assessment_type=AssessmentType.COURSEWORK,
        maximum_marks=50.0,
        weight=40.0,
        obtained_marks=40.0,
    )
    # (40 / 50) * 40 = 32.0 weighted contribution
    assert assessment.weighted_contribution == 32.0

    result = Result(
        course_registration_id=registration.id,
        total_marks=80.0,
        grade="A",
        grade_points=5.0,
        result_status=ResultStatus.PUBLISHED,
        is_pass=True,
    )
    assert result.grade == "A"
    assert result.is_pass is True

    progression = ProgressionDecision(
        student_id=student.id,
        academic_year_id=academic_year.id,
        semester_id=semester.id,
        study_year=1,
        swa=78.5,
        cwa=78.5,
        attempted_credit_units=20,
        passed_credit_units=20,
        cumulative_completed_credit_units=20,
        outcome=ProgressionOutcome.PROGRESSED,
        decision_reason="Satisfied all requirements with good academic standing.",
    )
    assert progression.outcome == ProgressionOutcome.PROGRESSED

    graduation = GraduationAuditRecord(
        student_id=student.id,
        programme_id=programme.id,
        academic_clearance=True,
        financial_clearance=True,
        required_credits=120,
        accumulated_credits=120,
        final_cwa=78.5,
        degree_classification="First Class Honours",
        outstanding_balance=Decimal("0.00"),
        eligibility_status=GraduationEligibilityStatus.ELIGIBLE,
        audit_notes="All academic and financial requirements cleared.",
        graduating_year=2026,
    )
    assert graduation.eligibility_status == GraduationEligibilityStatus.ELIGIBLE


def test_financial_decimal_arithmetic():
    """Verify that monetary amounts preserve Decimal precision without floating point inaccuracies."""
    fee_struct = FeeStructure(
        programme_id="prog-1",
        academic_year="2025/2026",
        study_year=1,
        fee_category=FeeCategory.TUITION,
        amount=Decimal("1500000.50"),
    )
    assert isinstance(fee_struct.amount, Decimal)
    assert fee_struct.amount == Decimal("1500000.50")

    invoice = FeeInvoice(
        student_id="std-1",
        invoice_number="INV-2026-001",
        academic_year_id="ay-1",
        semester_id="sem-1",
        total_amount=Decimal("1500000.50"),
        paid_amount=Decimal("500000.25"),
        outstanding_amount=Decimal("1000000.25"),
        items=[
            FeeItem(
                category=FeeCategory.TUITION,
                description="Tuition Fee Semester 1",
                amount=Decimal("1500000.50")
            )
        ]
    )
    assert invoice.total_amount - invoice.paid_amount == Decimal("1000000.25")

    payment = Payment(
        student_id="std-1",
        invoice_id=invoice.id,
        transaction_reference="TXN-2026-9999",
        amount_paid=Decimal("500000.25"),
        payment_method=PaymentMethod.BANK_TRANSFER,
        verification_status=PaymentStatus.VERIFIED,
    )
    assert payment.amount_paid == Decimal("500000.25")


def test_in_memory_repository_contract():
    """Verify CRUD, indexing, isolation, and immutability in InMemoryRepository."""
    repo = InMemoryStudentRepository()

    student = Student(
        registration_number="REG/2026/002",
        first_name="Bob",
        last_name="Johnson",
        gender=Gender.MALE,
        date_of_birth=date(2002, 11, 20),
        email="bob.johnson@university.ac.ug",
        admission_date=date(2023, 8, 15),
        admission_year=2023,
        programme_id="prog-1",
    )

    # 1. Add
    added = repo.add(student)
    assert added.id == student.id
    assert repo.count() == 1
    assert repo.exists(student.id) is True

    # 2. Get by primary ID
    fetched = repo.get(student.id)
    assert fetched is not None
    assert fetched.registration_number == "REG/2026/002"

    # 3. Domain query index (lookup by reg number)
    by_reg = repo.get_by_reg_number("reg/2026/002")  # Case insensitive
    assert by_reg is not None
    assert by_reg.id == student.id

    # 4. Domain query index (lookup by email)
    by_email = repo.get_by_email("BOB.JOHNSON@UNIVERSITY.AC.UG")
    assert by_email is not None
    assert by_email.id == student.id

    # 5. Isolation / deep copy protection
    fetched.first_name = "ModifiedOutside"
    refetched = repo.get(student.id)
    assert refetched.first_name == "Bob"

    # 6. Update
    fetched.first_name = "Robert"
    updated = repo.update(fetched)
    assert updated.first_name == "Robert"
    assert repo.get(student.id).first_name == "Robert"

    # 7. Delete
    deleted = repo.delete(student.id)
    assert deleted is True
    assert repo.count() == 0
    assert repo.get(student.id) is None


def test_repository_container_isolation():
    """Verify that container stores repositories and reset_all works."""
    assert container.students is not None
    assert container.programmes is not None
    assert container.course_units is not None

    student = Student(
        registration_number="REG/TEST/999",
        first_name="Test",
        last_name="User",
        gender=Gender.OTHER,
        date_of_birth=date(2000, 1, 1),
        email="test.user@university.ac.ug",
        admission_date=date(2024, 1, 1),
        admission_year=2024,
        programme_id="prog-test",
    )
    container.students.add(student)
    assert container.students.count() == 1

    container.reset_all()
    assert container.students.count() == 0
