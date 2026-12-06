"""Domain models package.
Exposes all domain entities for the University Information System.
"""

from app.models.academic_year import AcademicYear
from app.models.assessment import Assessment
from app.models.audit import AuditLog
from app.models.base import BaseEntity
from app.models.course_unit import CourseUnit
from app.models.department import Department
from app.models.exam import SpecialExamApplication
from app.models.faculty import Faculty, School
from app.models.fee import FeeInvoice, FeeItem, FeeStructure
from app.models.graduation import GraduationAuditRecord
from app.models.institution import Institution
from app.models.payment import Payment
from app.models.programme import Programme
from app.models.progression import ProgressionDecision, ProgressionRule
from app.models.registration import CourseRegistration
from app.models.result import Result
from app.models.semester import Semester
from app.models.student import Student

__all__ = [
    "BaseEntity",
    "Institution",
    "Faculty",
    "School",
    "Department",
    "Programme",
    "Student",
    "AcademicYear",
    "Semester",
    "CourseUnit",
    "CourseRegistration",
    "Assessment",
    "Result",
    "SpecialExamApplication",
    "FeeStructure",
    "FeeInvoice",
    "FeeItem",
    "Payment",
    "ProgressionDecision",
    "ProgressionRule",
    "GraduationAuditRecord",
    "AuditLog",
]
