"""Health and diagnostic router.
Provides probes for uptime monitors, container orchestrators, and system diagnostics.
"""

from datetime import datetime, timezone
import time
from fastapi import APIRouter, Depends
from app.core.config import Settings, get_settings
from app.core.responses import APIResponse
from app.repositories.container import RepositoryContainer, get_container
from app.schemas.health import HealthStatus, PingResponse

router = APIRouter(tags=["System Health & Diagnostics"])

START_TIME = time.time()


@router.get(
    "/health",
    response_model=APIResponse[HealthStatus],
    summary="Comprehensive System Health Check",
    description="Returns detailed runtime diagnostics, uptime, storage backend state, and repository record counts."
)
def get_health(
    settings: Settings = Depends(get_settings),
    container: RepositoryContainer = Depends(get_container)
) -> APIResponse[HealthStatus]:
    repo_counts = {
        "faculties": container.faculties.count(),
        "departments": container.departments.count(),
        "programmes": container.programmes.count(),
        "students": container.students.count(),
        "academic_years": container.academic_years.count(),
        "semesters": container.semesters.count(),
        "course_units": container.course_units.count(),
        "registrations": container.registrations.count(),
        "assessments": container.assessments.count(),
        "results": container.results.count(),
        "payments": container.payments.count(),
        "progressions": container.progressions.count(),
        "graduations": container.graduations.count(),
    }

    health_data = HealthStatus(
        status="healthy",
        app_name=settings.APP_NAME,
        version=settings.APP_VERSION,
        environment=settings.ENVIRONMENT,
        storage_backend=settings.STORAGE_BACKEND,
        institution_name=settings.INSTITUTION_NAME,
        institution_code=settings.INSTITUTION_CODE,
        uptime_seconds=round(time.time() - START_TIME, 2),
        repository_counts=repo_counts,
        timestamp=datetime.now(timezone.utc),
    )

    return APIResponse(
        success=True,
        data=health_data,
        message="System operational."
    )


@router.get(
    "/ping",
    response_model=APIResponse[PingResponse],
    summary="Lightweight Ping Probe",
    description="Quick liveness probe returning pong acknowledgement."
)
def ping() -> APIResponse[PingResponse]:
    return APIResponse(
        success=True,
        data=PingResponse(
            status="pong",
            timestamp=datetime.now(timezone.utc)
        ),
        message="Pong"
    )
