"""Domain enumerations and constants for the University System.
All statuses, award types, assessment categories, and academic classifications are centralized here.
"""

from enum import Enum


class EntityStatus(str, Enum):
    """General lifecycle status for institutional entities."""
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"
    ARCHIVED = "ARCHIVED"


class StudentStatus(str, Enum):
    """Student enrolment status."""
    ACTIVE = "ACTIVE"
    DEFERRED = "DEFERRED"
    SUSPENDED = "SUSPENDED"
    COMPLETED = "COMPLETED"
    WITHDRAWN = "WITHDRAWN"


class Gender(str, Enum):
    """Student biological sex / gender classification."""
    MALE = "MALE"
    FEMALE = "FEMALE"
    OTHER = "OTHER"


class AwardType(str, Enum):
    """Academic qualification awarded upon completion."""
    CERTIFICATE = "CERTIFICATE"
    DIPLOMA = "DIPLOMA"
    BACHELORS = "BACHELORS"
    POSTGRADUATE_DIPLOMA = "POSTGRADUATE_DIPLOMA"
    MASTERS = "MASTERS"
    DOCTORATE = "DOCTORATE"


class AcademicPeriodStatus(str, Enum):
    """Lifecycle status of academic years and semesters."""
    PLANNED = "PLANNED"
    ACTIVE = "ACTIVE"
    CLOSED = "CLOSED"
    ARCHIVED = "ARCHIVED"


class RegistrationStatus(str, Enum):
    """Course registration attempt status."""
    REGISTERED = "REGISTERED"
    APPROVED = "APPROVED"
    CANCELLED = "CANCELLED"
    REPEATED = "REPEATED"
    SUPPLEMENTARY = "SUPPLEMENTARY"
    AUDIT = "AUDIT"


class AssessmentType(str, Enum):
    """Types of academic assessment components."""
    COURSEWORK = "COURSEWORK"
    CAT = "CAT"
    ASSIGNMENT = "ASSIGNMENT"
    PRACTICAL = "PRACTICAL"
    EXAMINATION = "EXAMINATION"
    SUPPLEMENTARY_EXAMINATION = "SUPPLEMENTARY_EXAMINATION"


class ResultStatus(str, Enum):
    """Lifecycle of official examination/course results."""
    DRAFT = "DRAFT"
    SUBMITTED = "SUBMITTED"
    APPROVED = "APPROVED"
    PUBLISHED = "PUBLISHED"
    AMENDED = "AMENDED"
    REJECTED = "REJECTED"


class ProgressionOutcome(str, Enum):
    """Academic progression standing decisions."""
    PROGRESSED = "PROGRESSED"
    PROGRESSED_WITH_OUTSTANDING = "PROGRESSED_WITH_OUTSTANDING"
    ACADEMIC_PROBATION = "ACADEMIC_PROBATION"
    REPEAT_SEMESTER = "REPEAT_SEMESTER"
    REPEAT_COURSE_UNIT = "REPEAT_COURSE_UNIT"
    SUSPENDED_ACADEMIC_REVIEW = "SUSPENDED_ACADEMIC_REVIEW"
    COMPLETED = "COMPLETED"
    DISCONTINUED = "DISCONTINUED"


class FeeCategory(str, Enum):
    """Categories of student financial fees."""
    TUITION = "TUITION"
    REGISTRATION = "REGISTRATION"
    EXAMINATION = "EXAMINATION"
    LIBRARY = "LIBRARY"
    LABORATORY = "LABORATORY"
    DEVELOPMENT = "DEVELOPMENT"
    GRADUATION = "GRADUATION"
    LATE_REGISTRATION = "LATE_REGISTRATION"
    OTHER = "OTHER"


class InvoiceStatus(str, Enum):
    """Fee invoice payment status."""
    PENDING = "PENDING"
    PARTIALLY_PAID = "PARTIALLY_PAID"
    PAID = "PAID"
    CANCELLED = "CANCELLED"
    WAIVED = "WAIVED"


class PaymentMethod(str, Enum):
    """Payment channels."""
    BANK_TRANSFER = "BANK_TRANSFER"
    MOBILE_MONEY = "MOBILE_MONEY"
    CREDIT_CARD = "CREDIT_CARD"
    CHEQUE = "CHEQUE"
    CASH = "CASH"


class PaymentStatus(str, Enum):
    """Verification status for payments."""
    PENDING = "PENDING"
    VERIFIED = "VERIFIED"
    REJECTED = "REJECTED"
    REFUNDED = "REFUNDED"


class GraduationEligibilityStatus(str, Enum):
    """Graduation audit outcome."""
    ELIGIBLE = "ELIGIBLE"
    INELIGIBLE = "INELIGIBLE"
    CONDITIONAL = "CONDITIONAL"


class UserRole(str, Enum):
    """Institutional access control roles."""
    SYSTEM_ADMINISTRATOR = "SYSTEM_ADMINISTRATOR"
    REGISTRAR = "REGISTRAR"
    ACADEMIC_ADMINISTRATOR = "ACADEMIC_ADMINISTRATOR"
    FACULTY_ADMINISTRATOR = "FACULTY_ADMINISTRATOR"
    DEPARTMENT_ADMINISTRATOR = "DEPARTMENT_ADMINISTRATOR"
    FINANCE_OFFICER = "FINANCE_OFFICER"
    LECTURER = "LECTURER"
    STUDENT = "STUDENT"
