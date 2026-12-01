"""Common schema components for pagination, query filtering, and metadata."""

from typing import Any, Dict, Optional
from pydantic import BaseModel, Field


class PaginationParams(BaseModel):
    """Standard query parameters for list pagination."""
    skip: int = Field(0, ge=0, description="Number of records to skip.")
    limit: int = Field(50, ge=1, le=500, description="Maximum number of records to return.")


class PageMeta(BaseModel):
    """Pagination metadata included in paginated responses."""
    total: int = Field(..., description="Total count of available matching items.")
    skip: int = Field(..., description="Number of items skipped.")
    limit: int = Field(..., description="Maximum items per page requested.")
    has_more: bool = Field(..., description="True if more pages exist.")
