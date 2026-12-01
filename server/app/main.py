"""FastAPI Application Entry Point.
University Student Academic Progression & Management System Backend.
Configures middleware, exception handlers, documentation, and API routing.
"""

from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import AsyncGenerator
from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.exceptions import UniversityException
from app.core.responses import APIResponse, ErrorDetail, ErrorResponse
from app.routers.health import router as health_router


# OpenAPI Tags Description for Swagger Documentation
OPENAPI_TAGS = [
    {
        "name": "System Health & Diagnostics",
        "description": "Liveness probes, readiness checks, and system statistics.",
    },
    {
        "name": "Faculties & Institutional Structure",
        "description": "Management of academic faculties, colleges, and structural divisions.",
    },
    {
        "name": "Departments",
        "description": "Department management under parent faculties.",
    },
    {
        "name": "Academic Programmes",
        "description": "Degree and diploma curricula, required credit units, and award types.",
    },
    {
        "name": "Students",
        "description": "Student admission records, profiles, and academic standing status.",
    },
    {
        "name": "Academic Years & Semesters",
        "description": "Calendar sessions, semester terms, and operational windows.",
    },
    {
        "name": "Course Units",
        "description": "Credit-bearing courses, study year assignments, and syllabus modules.",
    },
    {
        "name": "Course Registrations",
        "description": "Student course registration, add/drop periods, repeats, and retakes.",
    },
    {
        "name": "Assessments & Continuous Evaluation",
        "description": "Coursework, CATs, practicals, assignments, and examination components.",
    },
    {
        "name": "Examination Results",
        "description": "Grade point calculation, result moderation, and formal publication.",
    },
    {
        "name": "Academic Calculations",
        "description": "Semester Weighted Average (SWA), Cumulative Weighted Average (CWA), and credit tallies.",
    },
    {
        "name": "Degree Classification",
        "description": "Automated honours classification engine governed by programme regulations.",
    },
    {
        "name": "Academic Progression",
        "description": "Automated standing decisions (Progressed, Probation, Repeat Semester/Unit, Suspension).",
    },
    {
        "name": "Fee Structures & Invoicing",
        "description": "Tuition, examination, and laboratory fees with Decimal financial arithmetic.",
    },
    {
        "name": "Payments & Reconciliation",
        "description": "Financial receipts, transaction verification, and ledger reconciliation.",
    },
    {
        "name": "Graduation Management",
        "description": "Seven-point graduation eligibility audit and degree clearance.",
    },
    {
        "name": "Academic & Financial Reporting",
        "description": "Official transcripts, progression summaries, fee statements, and cohort analytics.",
    },
]


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Application lifespan context manager for startup and shutdown hooks."""
    # Startup: Initialize repositories, verify settings, log startup
    print(f"[*] Starting {settings.APP_NAME} v{settings.APP_VERSION}")
    print(f"[*] Environment: {settings.ENVIRONMENT} | Storage Backend: {settings.STORAGE_BACKEND}")
    print(f"[*] Institution: {settings.INSTITUTION_NAME} ({settings.INSTITUTION_CODE})")
    yield
    # Shutdown: Clean up connections or resources
    print(f"[*] Shutting down {settings.APP_NAME}")


def create_application() -> FastAPI:
    """FastAPI application factory configuring docs, middleware, and exception handlers."""
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description=(
            "### Enterprise Academic Progression & University Information Management Backend\n\n"
            "This system models university data structures and automates key institutional processes:\n"
            "- **Institutional Structure**: Faculties, Departments, and Degree Programmes\n"
            "- **Student Life Cycle**: Admission, Enrolment, and Academic Records\n"
            "- **Curriculum & Enrolment**: Course Units, Academic Years, and Registrations\n"
            "- **Evaluation Engine**: Continuous Assessment, Examinations, and Result Moderation\n"
            "- **Academic Calculations**: SWA, CWA, Completed/Outstanding Credits, Repeat Handling\n"
            "- **Degree Classification**: First Class, Second Upper, Second Lower, Pass\n"
            "- **Progression Engine**: Automated Standing (Progressed, Probation, Repeat, Suspension)\n"
            "- **Finance Engine**: Itemized Invoicing, Payments, Decimal Arithmetic, Financial Clearance\n"
            "- **Graduation Management**: Comprehensive Academic, Financial, and Senate Clearance Audits\n"
            "- **Reporting**: Transcripts, Progression History, Enrolment, and Financial Statements\n\n"
            "Designed with a clean repository architecture to support seamless migration to Supabase PostgreSQL."
        ),
        openapi_tags=OPENAPI_TAGS,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    # CORS Middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.ALLOWED_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # ---------------------------------------------------------
    # Exception Handlers
    # ---------------------------------------------------------

    @app.exception_handler(UniversityException)
    async def university_exception_handler(request: Request, exc: UniversityException):
        """Handler for all domain and business rule exceptions."""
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
        """Standardized handler for Pydantic request validation errors."""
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
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content=error_payload.model_dump(mode="json"),
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception):
        """Catch-all handler for unhandled internal exceptions."""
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

    # ---------------------------------------------------------
    # Route Registration
    # ---------------------------------------------------------

    # Root welcome and metadata endpoint
    @app.get(
        "/",
        response_model=APIResponse[dict],
        summary="System Root & API Overview",
        tags=["System Health & Diagnostics"]
    )
    def root() -> APIResponse[dict]:
        return APIResponse(
            success=True,
            data={
                "system": settings.APP_NAME,
                "version": settings.APP_VERSION,
                "institution": f"{settings.INSTITUTION_NAME} ({settings.INSTITUTION_CODE})",
                "environment": settings.ENVIRONMENT,
                "storage_backend": settings.STORAGE_BACKEND,
                "docs_url": "/docs",
                "redoc_url": "/redoc",
                "openapi_url": "/openapi.json",
                "api_prefix": settings.API_V1_PREFIX,
                "status": "online",
            },
            message="Welcome to the University Student Academic Progression & Management Backend."
        )

    # Health router mounted at root level and API prefix
    app.include_router(health_router, prefix="")
    app.include_router(health_router, prefix=settings.API_V1_PREFIX)

    return app


app = create_application()
