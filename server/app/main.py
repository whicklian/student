"""FastAPI Application Entry Point.
MMUST — University Student Academic Progression & Management System Backend.
Configures middleware, static MMUST badge assets, custom Swagger UI, exception handlers, and API routing.
"""

from contextlib import asynccontextmanager
from pathlib import Path
import time
from typing import AsyncGenerator
from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.docs import get_swagger_ui_html
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.core.events import event_bus
from app.core.exceptions import UniversityException
from app.core.metrics import latency_metrics
from app.core.responses import APIResponse, ErrorDetail, ErrorResponse
from app.routers import (
    academic_router,
    exam_router,
    finance_router,
    graduation_router,
    health_router,
    institutional_router,
    progression_router,
    registration_router,
    reporting_router,
    result_router,
    seed_router,
    student_router,
)

STATIC_DIR = Path(__file__).resolve().parent / "static"

OPENAPI_TAGS = [
    {"name": "System Health & Diagnostics", "description": "Liveness probes, readiness checks, MMUST data seeder, and system statistics."},
    {"name": "Faculties & Institutional Structure", "description": "Institutions, Schools, Faculties, Colleges, and Institutes."},
    {"name": "Departments", "description": "Department management under parent Schools/Faculties."},
    {"name": "Academic Programmes", "description": "Degree and diploma curricula, required credit units, and configurable regulations."},
    {"name": "Students", "description": "Student admission records, profiles, administrative holds, and academic standing status."},
    {"name": "Academic Years & Semesters", "description": "Calendar sessions, semester terms, and operational windows."},
    {"name": "Course Units", "description": "Credit-bearing courses, study year assignments, and syllabus modules."},
    {"name": "Course Registrations", "description": "Student course registration, year guards, repeats, and cancellations."},
    {"name": "Special & Supplementary Examinations", "description": "Special exam applications/approvals (uncapped) and supplementary exam eligibility/registration (capped)."},
    {"name": "Assessments & Continuous Evaluation", "description": "Coursework, CATs, practicals, assignments, and examination components."},
    {"name": "Examination Results", "description": "Grade point calculation, supplementary capping, and formal result publication."},
    {"name": "Academic Calculations", "description": "Semester Weighted Average (SWA), Cumulative Weighted Average (CWA), and credit tallies."},
    {"name": "Degree Classification", "description": "Automated honours classification engine governed by programme regulations."},
    {"name": "Academic Progression", "description": "Real-time progression engine enforcing failure blocks, supplementary holds, repeats, and year advancement."},
    {"name": "Fee Structures & Invoicing", "description": "Tuition, examination, and laboratory fees with Decimal financial arithmetic."},
    {"name": "Payments & Reconciliation", "description": "Financial receipts, transaction verification, overpayment tracking, and financial clearance."},
    {"name": "Graduation Management", "description": "Seven-point graduation eligibility audit and degree clearance."},
    {"name": "Academic & Financial Reporting", "description": "Official transcripts, progression summaries, fee statements, and cohort analytics."},
    {"name": "Real-Time Events & Audit Trail", "description": "Live Server-Sent Events (SSE) stream and immutable institutional audit logs."},
]


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Application lifespan context manager for startup and shutdown hooks."""
    print(f"[*] Starting {settings.APP_NAME} v{settings.APP_VERSION}")
    print(f"[*] Environment: {settings.ENVIRONMENT} | Storage Backend: {settings.STORAGE_BACKEND}")
    print(f"[*] Institution: {settings.INSTITUTION_NAME} ({settings.INSTITUTION_CODE}) — {settings.INSTITUTION_MOTTO}")
    yield
    print(f"[*] Shutting down {settings.APP_NAME}")


def create_application() -> FastAPI:
    """FastAPI application factory configuring MMUST branding, docs, middleware, and exception handlers."""
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description=(
            "![MMUST Official Badge](/static/mmust-badge.svg)\n\n"
            f"### {settings.INSTITUTION_NAME} ({settings.INSTITUTION_CODE}) — *{settings.INSTITUTION_MOTTO}*\n\n"
            "Real-Time University Student Academic Progression & Management Backend automating:\n"
            "- **Institutions, Schools/Faculties, Departments & Programmes**\n"
            "- **Student Admission, Enrolment & Administrative Holds**\n"
            "- **Course Registration** with Study-Year Guards & Duplicate Prevention\n"
            "- **Fee Structures, Invoicing, Decimal Payments & Financial Clearance**\n"
            "- **Assessments, Main Exams, Special Exams (Uncapped) & Supplementary Exams (Capped)**\n"
            "- **SWA, CWA, GPA/CGPA & Credit Accumulation**\n"
            "- **Academic Progression** (Failed students are blocked from advancing to next year)\n"
            "- **Degree Classification & 7-Point Graduation Audits**\n"
            "- **Official Transcripts, Institutional Reports & Live Real-Time SSE Event Stream**"
        ),
        openapi_tags=OPENAPI_TAGS,
        docs_url=None,
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    # Mount static assets (MMUST SVG badge)
    if STATIC_DIR.exists():
        app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.ALLOWED_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def p99_latency_middleware(request: Request, call_next):
        """Measures per-request latency in real time and attaches X-Response-Time-Ms header."""
        t0 = time.perf_counter()
        response = await call_next(request)
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        # Exclude long-lived SSE stream from request latency percentiles
        if not request.url.path.endswith("/events/stream"):
            latency_metrics.record(elapsed_ms)
        response.headers["X-Response-Time-Ms"] = f"{elapsed_ms:.2f}"
        return response

    # Custom Swagger UI with MMUST badge favicon
    @app.get("/docs", include_in_schema=False)
    async def custom_swagger_ui_html() -> HTMLResponse:
        return get_swagger_ui_html(
            openapi_url=app.openapi_url or "/openapi.json",
            title=f"{settings.INSTITUTION_CODE} — API Documentation",
            swagger_favicon_url="/static/mmust-badge.svg",
        )

    @app.exception_handler(UniversityException)
    async def university_exception_handler(request: Request, exc: UniversityException):
        error_payload = ErrorResponse(
            success=False,
            error=ErrorDetail(
                code=exc.error_code,
                message=exc.message,
                details=exc.details,
            ),
        )
        return JSONResponse(
            status_code=exc.status_code,
            content=error_payload.model_dump(mode="json"),
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError):
        formatted_errors = []
        for err in exc.errors():
            loc = " -> ".join([str(x) for x in err.get("loc", [])])
            formatted_errors.append({
                "location": loc,
                "message": err.get("msg"),
                "type": err.get("type"),
            })
        error_payload = ErrorResponse(
            success=False,
            error=ErrorDetail(
                code="REQUEST_VALIDATION_ERROR",
                message="Request payload failed structural or type validation.",
                details=formatted_errors,
            ),
        )
        return JSONResponse(
            status_code=getattr(status, "HTTP_422_UNPROCESSABLE_CONTENT", 422),
            content=error_payload.model_dump(mode="json"),
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception):
        error_payload = ErrorResponse(
            success=False,
            error=ErrorDetail(
                code="INTERNAL_SERVER_ERROR",
                message="An unexpected system error occurred while processing the request.",
                details={"error_type": type(exc).__name__, "message": str(exc)} if settings.DEBUG else None,
            ),
        )
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=error_payload.model_dump(mode="json"),
        )

    @app.get(
        "/",
        response_model=APIResponse[dict],
        summary="System Root & API Overview",
        tags=["System Health & Diagnostics"],
    )
    def root() -> APIResponse[dict]:
        return APIResponse(
            success=True,
            data={
                "system": settings.APP_NAME,
                "version": settings.APP_VERSION,
                "institution": f"{settings.INSTITUTION_NAME} ({settings.INSTITUTION_CODE})",
                "motto": settings.INSTITUTION_MOTTO,
                "badge_url": "/static/mmust-badge.svg",
                "environment": settings.ENVIRONMENT,
                "storage_backend": settings.STORAGE_BACKEND,
                "docs_url": "/docs",
                "redoc_url": "/redoc",
                "openapi_url": "/openapi.json",
                "api_prefix": settings.API_V1_PREFIX,
                "seed_mmust_endpoint": f"{settings.API_V1_PREFIX}/seed/mmust",
                "realtime_events_stream": f"{settings.API_V1_PREFIX}/events/stream",
                "status": "online",
            },
            message=f"Welcome to {settings.INSTITUTION_NAME} ({settings.INSTITUTION_CODE}) Academic Progression Backend.",
        )

    # Mount health at root & API v1
    app.include_router(health_router, prefix="")
    app.include_router(health_router, prefix=settings.API_V1_PREFIX)

    # Mount all domain routers under /api/v1
    for domain_router in (
        seed_router,
        institutional_router,
        student_router,
        academic_router,
        registration_router,
        exam_router,
        result_router,
        progression_router,
        finance_router,
        graduation_router,
        reporting_router,
    ):
        app.include_router(domain_router, prefix=settings.API_V1_PREFIX)

    return app


app = create_application()
