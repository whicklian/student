"""MMUST Demo Data Seeder Router.
Populates Masinde Muliro University of Science and Technology (MMUST) schools,
departments, programmes, academic year, semesters, and sample course units in one call.
"""

from datetime import date
from decimal import Decimal
from typing import Any, Dict
from fastapi import APIRouter, Depends, status
from app.core.constants import AcademicUnitType, AwardType, FeeCategory, Gender
from app.core.responses import APIResponse
from app.repositories.container import RepositoryContainer, get_container
from app.services.academic_calendar_service import AcademicCalendarService
from app.services.finance_service import FinanceService
from app.services.institutional_service import InstitutionalService
from app.services.student_service import StudentService

router = APIRouter(tags=["System Health & Diagnostics"])

MMUST_GRADE_SCALE = [
    {"min_mark": 70.0, "max_mark": 100.0, "grade": "A", "grade_points": 5.0, "is_pass": True},
    {"min_mark": 60.0, "max_mark": 69.99, "grade": "B", "grade_points": 4.0, "is_pass": True},
    {"min_mark": 50.0, "max_mark": 59.99, "grade": "C", "grade_points": 3.0, "is_pass": True},
    {"min_mark": 40.0, "max_mark": 49.99, "grade": "D", "grade_points": 2.0, "is_pass": True},
    {"min_mark": 0.0, "max_mark": 39.99, "grade": "E", "grade_points": 0.0, "is_pass": False},
]


@router.post(
    "/seed/mmust",
    response_model=APIResponse[Dict[str, Any]],
    status_code=status.HTTP_201_CREATED,
    summary="Seed Masinde Muliro University of Science & Technology (MMUST) Data",
)
def seed_mmust_data(container: RepositoryContainer = Depends(get_container)):
    """Populate MMUST institutional structure, 2025/2026 academic calendar, courses, fee structure, and sample student."""
    inst_svc = InstitutionalService(container)
    cal_svc = AcademicCalendarService(container)
    student_svc = StudentService(container)
    fin_svc = FinanceService(container)

    existing = container.institutions.get_by_code("MMUST")
    if existing:
        return APIResponse(
            data={"institution_id": existing.id, "already_seeded": True},
            message="MMUST data is already seeded.",
        )

    inst = inst_svc.create_institution(
        institution_code="MMUST",
        institution_name="Masinde Muliro University of Science and Technology",
        motto="University of Choice",
        address="P.O. Box 190-50100, Kakamega, Kenya",
        email="registrar@mmust.ac.ke",
        website="https://www.mmust.ac.ke",
    )

    sci = inst_svc.create_faculty(
        faculty_code="SCI",
        faculty_name="School of Computing and Informatics",
        institution_id=inst.id,
        unit_type=AcademicUnitType.SCHOOL,
        dean_name="Dr. Kelvin Omieno",
        description="Computing, Software Engineering, Information Technology, and Computer Science.",
    )
    sebe = inst_svc.create_faculty(
        faculty_code="SEBE",
        faculty_name="School of Engineering and Built Environment",
        institution_id=inst.id,
        unit_type=AcademicUnitType.SCHOOL,
        dean_name="Prof. Eng. Bernadette Sabuni",
    )
    sbe = inst_svc.create_faculty(
        faculty_code="SBE",
        faculty_name="School of Business and Economics",
        institution_id=inst.id,
        unit_type=AcademicUnitType.SCHOOL,
    )

    dept_cs = inst_svc.create_department("CS", "Department of Computer Science", sci.id)
    dept_it = inst_svc.create_department("IT", "Department of Information Technology", sci.id)

    prog_bcs = inst_svc.create_programme(
        programme_code="BCS",
        programme_name="Bachelor of Science in Computer Science",
        department_id=dept_cs.id,
        award_type=AwardType.BACHELORS,
        study_duration=4,
        required_credit_units=120,
        programme_regulations={
            "pass_mark": 40.0,
            "supplementary_cap_mark": 40.0,
            "grade_scale": MMUST_GRADE_SCALE,
            "progression_rules": {
                "minimum_swa": 40.0,
                "minimum_cwa": 40.0,
                "max_supplementary_units": 2,
                "require_all_units_passed_for_next_year": True,
            },
        },
    )

    ay = cal_svc.create_academic_year("2025/2026", date(2025, 9, 1), date(2026, 8, 31))
    sem1 = cal_svc.create_semester(ay.id, 1, date(2025, 9, 1), date(2025, 12, 20))
    sem2 = cal_svc.create_semester(ay.id, 2, date(2026, 1, 12), date(2026, 5, 15))

    csc110 = cal_svc.create_course_unit("CSC110", "Introduction to Computer Science", 3, prog_bcs.id, 1, 1, True)
    csc111 = cal_svc.create_course_unit("CSC111", "Structured Programming", 3, prog_bcs.id, 1, 1, True)
    mat110 = cal_svc.create_course_unit("MAT110", "Discrete Mathematics", 3, prog_bcs.id, 1, 1, True)
    csc210 = cal_svc.create_course_unit("CSC210", "Data Structures and Algorithms", 3, prog_bcs.id, 2, 1, True)

    fin_svc.create_fee_structure(
        programme_id=prog_bcs.id,
        academic_year="2025/2026",
        study_year=1,
        fee_category=FeeCategory.TUITION,
        amount=Decimal("45000.00"),
        description="MMUST Year 1 Tuition Fee (KES)",
    )

    student = student_svc.create_student(
        registration_number="SIT/B/01-00123/2025",
        first_name="Wanjiku",
        last_name="Kamau",
        gender=Gender.FEMALE,
        date_of_birth=date(2004, 6, 18),
        email="wanjiku.kamau@student.mmust.ac.ke",
        admission_date=date(2025, 9, 1),
        admission_year=2025,
        programme_id=prog_bcs.id,
        current_study_year=1,
    )

    return APIResponse(
        data={
            "institution": {"id": inst.id, "code": inst.institution_code, "name": inst.institution_name, "badge_url": "/static/mmust-badge.svg"},
            "schools": [sci.faculty_code, sebe.faculty_code, sbe.faculty_code],
            "departments": [dept_cs.department_code, dept_it.department_code],
            "programme_id": prog_bcs.id,
            "academic_year_id": ay.id,
            "semester_1_id": sem1.id,
            "semester_2_id": sem2.id,
            "courses": {"CSC110": csc110.id, "CSC111": csc111.id, "MAT110": mat110.id, "CSC210": csc210.id},
            "sample_student": {"id": student.id, "registration_number": student.registration_number, "name": student.full_name},
        },
        message="MMUST institutional data seeded successfully.",
    )
