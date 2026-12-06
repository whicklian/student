"""Domain and API exception classes for the University Information System.
Provides a clear, layered error handling mechanism.
"""

from typing import Any, Optional
from fastapi import status

HTTP_422 = getattr(status, "HTTP_422_UNPROCESSABLE_CONTENT", 422)


class UniversityException(Exception):
    """Base exception for all domain and business rule errors."""

    def __init__(
        self,
        message: str,
        error_code: str = "UNIVERSITY_ERROR",
        status_code: int = status.HTTP_400_BAD_REQUEST,
        details: Optional[Any] = None,
    ):
        super().__init__(message)
        self.message = message
        self.error_code = error_code
        self.status_code = status_code
        self.details = details or {}


class EntityNotFoundError(UniversityException):
    """Raised when a requested resource does not exist."""

    def __init__(self, entity_name: str, identifier: Any, details: Optional[Any] = None):
        super().__init__(
            message=f"{entity_name} with identifier '{identifier}' was not found.",
            error_code=f"{entity_name.upper()}_NOT_FOUND",
            status_code=status.HTTP_404_NOT_FOUND,
            details=details or {"entity": entity_name, "identifier": str(identifier)},
        )


class DuplicateEntityError(UniversityException):
    """Raised when an entity with a unique field already exists."""

    def __init__(self, entity_name: str, field_name: str, value: Any, details: Optional[Any] = None):
        super().__init__(
            message=f"{entity_name} with {field_name} '{value}' already exists.",
            error_code=f"DUPLICATE_{entity_name.upper()}_{field_name.upper()}",
            status_code=status.HTTP_409_CONFLICT,
            details=details or {"entity": entity_name, "field": field_name, "value": str(value)},
        )


class BusinessRuleViolationError(UniversityException):
    """Raised when a business rule or invariant is violated."""

    def __init__(self, message: str, error_code: str = "BUSINESS_RULE_VIOLATION", details: Optional[Any] = None):
        super().__init__(
            message=message,
            error_code=error_code,
            status_code=HTTP_422,
            details=details,
        )


class AcademicRegulationError(UniversityException):
    """Raised when an academic policy or examination rule is broken."""

    def __init__(self, message: str, rule_name: str = "GENERAL_REGULATION", details: Optional[Any] = None):
        super().__init__(
            message=message,
            error_code=f"ACADEMIC_REGULATION_{rule_name.upper()}",
            status_code=HTTP_422,
            details=details,
        )


class FinancialClearanceError(UniversityException):
    """Raised when a financial rule, invoice condition, or clearance requirement fails."""

    def __init__(self, message: str, error_code: str = "FINANCIAL_HOLD", details: Optional[Any] = None):
        super().__init__(
            message=message,
            error_code=error_code,
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            details=details,
        )


class DataIntegrityError(UniversityException):
    """Raised when referential integrity or structural constraints fail."""

    def __init__(self, message: str, details: Optional[Any] = None):
        super().__init__(
            message=message,
            error_code="DATA_INTEGRITY_VIOLATION",
            status_code=status.HTTP_400_BAD_REQUEST,
            details=details,
        )


class UnauthorizedError(UniversityException):
    """Raised when an operation lacks authentication credentials."""

    def __init__(self, message: str = "Authentication required.", details: Optional[Any] = None):
        super().__init__(
            message=message,
            error_code="UNAUTHORIZED",
            status_code=status.HTTP_401_UNAUTHORIZED,
            details=details,
        )


class ForbiddenError(UniversityException):
    """Raised when an authenticated actor lacks necessary permissions."""

    def __init__(self, message: str = "Access denied for this resource.", details: Optional[Any] = None):
        super().__init__(
            message=message,
            error_code="FORBIDDEN",
            status_code=status.HTTP_403_FORBIDDEN,
            details=details,
        )
