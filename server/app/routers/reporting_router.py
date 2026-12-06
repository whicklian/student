"""Reporting, Analytics, Audit Logs, and Real-Time Event Stream (SSE) REST router."""

from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from app.core.constants import StudentStatus
from app.core.events import event_bus
from app.core.metrics import latency_metrics
from app.core.responses import APIResponse
from app.models.audit import AuditLog
from app.repositories.container import RepositoryContainer, get_container
from app.services.audit_service import AuditService
from app.services.reporting_service import ReportingService

router = APIRouter()


@router.get("/reports/academic-performance", response_model=APIResponse[Dict[str, Any]], tags=["Academic & Financial Reporting"])
def academic_performance_report(
    programme_id: Optional[str] = Query(None),
    status_filter: Optional[StudentStatus] = Query(None, alias="status"),
    container: RepositoryContainer = Depends(get_container),
):
    service = ReportingService(container)
    return APIResponse(data=service.get_academic_performance_report(programme_id=programme_id, status=status_filter))


@router.get("/reports/financial", response_model=APIResponse[Dict[str, Any]], tags=["Academic & Financial Reporting"])
def financial_report(
    programme_id: Optional[str] = Query(None),
    container: RepositoryContainer = Depends(get_container),
):
    service = ReportingService(container)
    return APIResponse(data=service.get_financial_report(programme_id=programme_id))


@router.get("/reports/progression", response_model=APIResponse[Dict[str, Any]], tags=["Academic & Financial Reporting"])
def progression_report(
    programme_id: Optional[str] = Query(None),
    container: RepositoryContainer = Depends(get_container),
):
    service = ReportingService(container)
    return APIResponse(data=service.get_progression_report(programme_id=programme_id))


@router.get("/reports/graduation", response_model=APIResponse[Dict[str, Any]], tags=["Academic & Financial Reporting"])
def graduation_report(
    programme_id: Optional[str] = Query(None),
    container: RepositoryContainer = Depends(get_container),
):
    service = ReportingService(container)
    return APIResponse(data=service.get_graduation_report(programme_id=programme_id))


@router.get("/audit-logs", response_model=APIResponse[List[AuditLog]], tags=["Real-Time Events & Audit Trail"])
def get_audit_logs(
    limit: int = Query(50, ge=1, le=500),
    entity_type: Optional[str] = Query(None),
    container: RepositoryContainer = Depends(get_container),
):
    service = AuditService(container)
    return APIResponse(data=service.get_recent_logs(limit=limit, entity_type=entity_type))


@router.get("/events/recent", response_model=APIResponse[List[Dict[str, Any]]], tags=["Real-Time Events & Audit Trail"])
def get_recent_events(limit: int = Query(50, ge=1, le=200)):
    return APIResponse(data=event_bus.recent(limit=limit))


@router.get("/events/stream", tags=["Real-Time Events & Audit Trail"], summary="Live Real-Time Event Stream (SSE)")
async def stream_real_time_events():
    """Server-Sent Events (SSE) endpoint streaming live registrations, payments, exam publications, and progression decisions via Redis Pub/Sub."""
    return StreamingResponse(event_bus.subscribe(), media_type="text/event-stream")


@router.get("/metrics", response_model=APIResponse[Dict[str, Any]], tags=["Real-Time Events & Audit Trail"], summary="Live P50/P95/P99 Latency & Redis Telemetry")
def get_system_metrics():
    """Returns live P50/P95/P99 latency metrics and Redis Pub/Sub health."""
    return APIResponse(
        data={
            "latency": latency_metrics.snapshot(),
            "redis": event_bus.redis_status(),
        },
        message="Real-time telemetry snapshot.",
    )
