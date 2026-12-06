"""Routers package initialization."""

from app.routers.academic_router import router as academic_router
from app.routers.exam_router import router as exam_router
from app.routers.finance_router import router as finance_router
from app.routers.graduation_router import router as graduation_router
from app.routers.health import router as health_router
from app.routers.institutional_router import router as institutional_router
from app.routers.progression_router import router as progression_router
from app.routers.registration_router import router as registration_router
from app.routers.reporting_router import router as reporting_router
from app.routers.result_router import router as result_router
from app.routers.seed_router import router as seed_router
from app.routers.student_router import router as student_router

__all__ = [
    "health_router",
    "institutional_router",
    "student_router",
    "academic_router",
    "registration_router",
    "exam_router",
    "result_router",
    "progression_router",
    "finance_router",
    "graduation_router",
    "reporting_router",
    "seed_router",
]
