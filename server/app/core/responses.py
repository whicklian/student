"""Standardized API response models.
Ensures uniform structure across successful and error responses.
"""

from datetime import datetime, timezone
from typing import Any, Generic, List, Optional, TypeVar
from pydantic import BaseModel, Field

T = TypeVar("T")


class ErrorDetail(BaseModel):
    """Encapsulates detailed error information."""
    code: str = Field(..., description="Machine-readable error classification code.")
    message: str = Field(..., description="Human-readable explanation of the error.")
    details: Optional[Any] = Field(None, description="Additional contextual details or validation traces.")


class APIResponse(BaseModel, Generic[T]):
    """Standard success envelope for API payloads."""
    success: bool = Field(True, description="Indicates if the request succeeded.")
    data: Optional[T] = Field(None, description="The payload returned by the endpoint.")
    message: Optional[str] = Field(None, description="Informational message regarding the operation.")
    meta: Optional[dict] = Field(None, description="Metadata such as pagination, count, or timestamps.")
    timestamp: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        description="UTC timestamp of the response generation."
    )


class ErrorResponse(BaseModel):
    """Standard error envelope for API failures."""
    success: bool = Field(False, description="Always False for error responses.")
    error: ErrorDetail = Field(..., description="Structured error payload.")
    timestamp: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        description="UTC timestamp of the error response."
    )
