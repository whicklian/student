"""Comprehensive end-to-end integration tests for the real-time University System.
Tests:
- Institution -> Schools -> Departments -> Programmes
- Student admission & validation
- Course registration & Study-Year Progression Guard
- Fee invoicing, Decimal payments, overpayment & financial clearance
- Assessments, main exams, unpublished vs published results
- Failure blocking progression to next year (SUPPLEMENTARY_REQUIRED & REPEAT_YEAR)
- Supplementary exams (capped at pass mark) unlocking next year upon pass
- Special exams (medical/compassionate, uncapped first sitting) holding then unlocking progression
- SWA, CWA, Degree Classification, 7-Point Graduation Audit & Real-Time Audit Events
"""

from fastapi import status


def _bootstrap_university(client):
    """Helper to create Institution -> School -> Department -> 2-year Programme -> Academic Year -> Semesters -> Courses."""
    inst = client.post("/api/v1/institutions", json={
        "institution_code": "NUST",
        "institution_name": "National University of Science and Technology",
        "motto": "Knowledge for Innovation",
    }).json()["data"]

    school = client.post("/api/v1/schools", json={
        "faculty_code": "SCI",
        "faculty_name": "School of Computing and Informatics",
        "institution_id": inst["id"],
        "unit_type": "SCHOOL",
        "dean_name": "Prof. Grace Okello",
    }).json()["data"]

    dept = client.post("/api/v1/departments", json={
        "department_code": "CS",
        "department_name": "Department of Computer Science",
        "faculty_id": school["id"],
    }).json()["data"]

    prog = client.post("/api/v1/programmes", json={
        "programme_code": "BCS",
        "programme_name": "Bachelor of Science in Computer Science",
        "department_id": dept["id"],
        "award_type": "BACHELORS",
        "study_duration": 2,
        "required_credit_units": 16,
        "programme_regulations": {
            "pass_mark": 50.0,
            "supplementary_cap_mark": 50.0,
            "progression_rules": {
                "max_supplementary_units": 2,
                "require_all_units_passed_for_next_year": True,
            },
        },
    }).json()["data"]

    ay = client.post("/api/v1/academic-years", json={
        "name": "2025/2026",
        "start_date": "2025-08-01",
        "end_date": "2026-07-31",
    }).json()["data"]

    sem1 = client.post("/api/v1/semesters", json={
        "academic_year_id": ay["id"],
        "semester_number": 1,
        "start_date": "2025-08-15",
        "end_date": "2025-12-20",
    }).json()["data"]

    sem2 = client.post("/api/v1/semesters", json={
        "academic_year_id": ay["id"],
        "semester_number": 2,
        "start_date": "2026-01-15",
        "end_date": "2026-05-30",
    }).json()["data"]

    # Year 1 courses (3 courses x 4 CU = 12 CU)
    cs101 = client.post("/api/v1/course-units", json={
        "course_code": "CS101", "course_name": "Intro to Programming",
        "credit_units": 4, "programme_id": prog["id"], "study_year": 1, "semester_designation": 1, "is_core": True,
    }).json()["data"]
    cs102 = client.post("/api/v1/course-units", json={
        "course_code": "CS102", "course_name": "Discrete Mathematics",
        "credit_units": 4, "programme_id": prog["id"], "study_year": 1, "semester_designation": 1, "is_core": True,
    }).json()["data"]
    cs103 = client.post("/api/v1/course-units", json={
        "course_code": "CS103", "course_name": "Computer Architecture",
        "credit_units": 4, "programme_id": prog["id"], "study_year": 1, "semester_designation": 1, "is_core": True,
    }).json()["data"]

    # Year 2 course (1 course x 4 CU = 4 CU -> Total 16 CU required for graduation)
    cs201 = client.post("/api/v1/course-units", json={
        "course_code": "CS201", "course_name": "Distributed Systems",
        "credit_units": 4, "programme_id": prog["id"], "study_year": 2, "semester_designation": 1, "is_core": True,
    }).json()["data"]

    return {
        "inst": inst, "school": school, "dept": dept, "prog": prog,
        "ay": ay, "sem1": sem1, "sem2": sem2,
        "cs101": cs101, "cs102": cs102, "cs103": cs103, "cs201": cs201,
    }


def _admit_student(client, prog_id, reg_no, first_name, email):
    res = client.post("/api/v1/students", json={
        "registration_number": reg_no,
        "first_name": first_name,
        "last_name": "Student",
        "gender": "FEMALE",
        "date_of_birth": "2003-04-10",
        "email": email,
        "admission_date": "2025-08-01",
        "admission_year": 2025,
        "programme_id": prog_id,
        "current_study_year": 1,
    })
    assert res.status_code == status.HTTP_201_CREATED
    return res.json()["data"]


def test_failure_blocks_next_year_and_supplementary_exam_unlocks_progression(client):
    """Verify:
    1. Year 1 student cannot register for Year 2 course.
    2. Failing 1 course blocks progression to Year 2 (SUPPLEMENTARY_REQUIRED).
    3. Sitting & passing Supplementary Exam caps official mark at 50% (preserving raw 78%).
    4. Re-evaluating progression advances student to Year 2, unlocking Year 2 registration.
    """
    env = _bootstrap_university(client)
    student = _admit_student(client, env["prog"]["id"], "NUST/2025/001", "Alice", "alice@nust.ac.ug")

    # Attempt to register Year 2 course while in Year 1 -> MUST BE BLOCKED
    blocked_y2 = client.post("/api/v1/registrations", json={
        "student_id": student["id"],
        "course_unit_id": env["cs201"]["id"],
        "academic_year_id": env["ay"]["id"],
        "semester_id": env["sem1"]["id"],
    })
    assert blocked_y2.status_code == 422
    assert blocked_y2.json()["error"]["code"] == "ACADEMIC_REGULATION_STUDY_YEAR_PROGRESSION_GUARD"

    # Register Year 1 courses
    r1 = client.post("/api/v1/registrations", json={
        "student_id": student["id"], "course_unit_id": env["cs101"]["id"],
        "academic_year_id": env["ay"]["id"], "semester_id": env["sem1"]["id"],
    }).json()["data"]
    r2 = client.post("/api/v1/registrations", json={
        "student_id": student["id"], "course_unit_id": env["cs102"]["id"],
        "academic_year_id": env["ay"]["id"], "semester_id": env["sem1"]["id"],
    }).json()["data"]
    r3 = client.post("/api/v1/registrations", json={
        "student_id": student["id"], "course_unit_id": env["cs103"]["id"],
        "academic_year_id": env["ay"]["id"], "semester_id": env["sem1"]["id"],
    }).json()["data"]

    # Duplicate registration in same period -> 409 Conflict
    dup_reg = client.post("/api/v1/registrations", json={
        "student_id": student["id"], "course_unit_id": env["cs101"]["id"],
        "academic_year_id": env["ay"]["id"], "semester_id": env["sem1"]["id"],
    })
    assert dup_reg.status_code == status.HTTP_409_CONFLICT

    # Record assessments for CS101: Coursework 32/40 (weight 40%) + Exam 48/60 (weight 60%) = 80%
    assert client.post("/api/v1/assessments", json={
        "course_registration_id": r1["id"], "assessment_type": "COURSEWORK",
        "maximum_marks": 40.0, "weight": 40.0, "obtained_marks": 32.0,
    }).status_code == 201
    assert client.post("/api/v1/assessments", json={
        "course_registration_id": r1["id"], "assessment_type": "EXAMINATION",
        "maximum_marks": 60.0, "weight": 60.0, "obtained_marks": 48.0,
    }).status_code == 201

    # Weight > 100% must fail
    bad_weight = client.post("/api/v1/assessments", json={
        "course_registration_id": r1["id"], "assessment_type": "CAT",
        "maximum_marks": 10.0, "weight": 10.0, "obtained_marks": 8.0,
    })
    assert bad_weight.status_code == 422

    # Compile CS101 from assessments (80% -> A), CS102 (70% -> B), CS103 (35% -> F FAIL!)
    res1 = client.post("/api/v1/results", json={"course_registration_id": r1["id"]}).json()["data"]
    assert res1["total_marks"] == 80.0
    assert res1["grade"] == "A"
    assert res1["result_status"] == "DRAFT"

    # Unpublished result must NOT count in SWA
    swa_before_pub = client.get(
        f"/api/v1/students/{student['id']}/semester-average",
        params={"academic_year_id": env["ay"]["id"], "semester_id": env["sem1"]["id"]},
    ).json()["data"]
    assert swa_before_pub["courses_evaluated"] == 0

    res2 = client.post("/api/v1/results", json={"course_registration_id": r2["id"], "total_marks": 70.0}).json()["data"]
    res3 = client.post("/api/v1/results", json={"course_registration_id": r3["id"], "total_marks": 35.0}).json()["data"]
    assert res3["is_pass"] is False

    # Publish all 3 results
    for rid in (res1["id"], res2["id"], res3["id"]):
        assert client.post(f"/api/v1/results/{rid}/publish").status_code == 200

    # Evaluate Progression -> MUST NOT GO TO YEAR 2 (SUPPLEMENTARY_REQUIRED)
    prog_fail = client.post(f"/api/v1/progression/evaluate/{student['id']}", json={
        "academic_year_id": env["ay"]["id"],
        "semester_id": env["sem1"]["id"],
        "advance_study_year": True,
    }).json()["data"]
    assert prog_fail["outcome"] == "SUPPLEMENTARY_REQUIRED"

    # Confirm student is STILL in Year 1
    student_after_fail = client.get(f"/api/v1/students/{student['id']}").json()["data"]
    assert student_after_fail["current_study_year"] == 1

    # Check supplementary eligible units
    supp_list = client.get(f"/api/v1/exams/supplementary/eligible/{student['id']}").json()["data"]
    assert len(supp_list) == 1
    assert supp_list[0]["course_code"] == "CS103"

    # Register for Supplementary Exam in Semester 2
    supp_reg = client.post("/api/v1/exams/supplementary/register", json={
        "student_id": student["id"],
        "course_unit_id": env["cs103"]["id"],
        "academic_year_id": env["ay"]["id"],
        "semester_id": env["sem2"]["id"],
    }).json()["data"]
    assert supp_reg["status"] == "SUPPLEMENTARY"
    assert supp_reg["attempt_number"] == 2

    # Student scores 78% raw in Supplementary Exam -> official mark capped at 50% (D)
    supp_res = client.post("/api/v1/results", json={
        "course_registration_id": supp_reg["id"],
        "total_marks": 78.0,
    }).json()["data"]
    assert supp_res["sitting_type"] == "SUPPLEMENTARY"
    assert supp_res["raw_marks"] == 78.0
    assert supp_res["total_marks"] == 50.0
    assert supp_res["is_capped"] is True
    assert supp_res["is_pass"] is True
    client.post(f"/api/v1/results/{supp_res['id']}/publish")

    # Re-evaluate Progression -> NOW PROGRESSED TO YEAR 2!
    prog_pass = client.post(f"/api/v1/progression/evaluate/{student['id']}", json={
        "academic_year_id": env["ay"]["id"],
        "semester_id": env["sem2"]["id"],
        "advance_study_year": True,
    }).json()["data"]
    assert prog_pass["outcome"] == "PROGRESSED"

    student_year2 = client.get(f"/api/v1/students/{student['id']}").json()["data"]
    assert student_year2["current_study_year"] == 2

    # Now student CAN register for Year 2 course CS201!
    r_y2 = client.post("/api/v1/registrations", json={
        "student_id": student["id"],
        "course_unit_id": env["cs201"]["id"],
        "academic_year_id": env["ay"]["id"],
        "semester_id": env["sem2"]["id"],
    })
    assert r_y2.status_code == status.HTTP_201_CREATED


def test_repeat_year_when_exceeding_max_supplementary_units(client):
    """Verify student failing 3 units (exceeding max_supplementary_units=2) gets REPEAT_YEAR and stays in Year 1."""
    env = _bootstrap_university(client)
    student = _admit_student(client, env["prog"]["id"], "NUST/2025/002", "Brian", "brian@nust.ac.ug")

    for cu in (env["cs101"], env["cs102"], env["cs103"]):
        reg = client.post("/api/v1/registrations", json={
            "student_id": student["id"], "course_unit_id": cu["id"],
            "academic_year_id": env["ay"]["id"], "semester_id": env["sem1"]["id"],
        }).json()["data"]
        res = client.post("/api/v1/results", json={"course_registration_id": reg["id"], "total_marks": 30.0}).json()["data"]
        client.post(f"/api/v1/results/{res['id']}/publish")

    decision = client.post(f"/api/v1/progression/evaluate/{student['id']}", json={
        "academic_year_id": env["ay"]["id"],
        "semester_id": env["sem1"]["id"],
        "advance_study_year": True,
    }).json()["data"]
    assert decision["outcome"] == "REPEAT_YEAR"
    assert client.get(f"/api/v1/students/{student['id']}").json()["data"]["current_study_year"] == 1


def test_special_exam_workflow_uncapped_and_graduation_with_finance_separation(client):
    """Verify:
    1. Special Exam application & Dean approval holds progression (SPECIAL_EXAM_PENDING).
    2. Special Exam result is UNCAPPED (e.g. 88% stays 88% Grade A, first sitting).
    3. Completing all credits yields First Class Honours.
    4. Unpaid fees keep Graduation CONDITIONAL (academic_clearance=True, financial_clearance=False).
    5. Paying fees via Decimal payment clears financial hold -> Graduation ELIGIBLE!
    6. Transcript, Reports, and Real-Time Audit Logs reflect the entire lifecycle.
    """
    env = _bootstrap_university(client)
    student = _admit_student(client, env["prog"]["id"], "NUST/2025/003", "Clara", "clara@nust.ac.ug")

    # Register 3 Year 1 courses
    r1 = client.post("/api/v1/registrations", json={
        "student_id": student["id"], "course_unit_id": env["cs101"]["id"],
        "academic_year_id": env["ay"]["id"], "semester_id": env["sem1"]["id"],
    }).json()["data"]
    r2 = client.post("/api/v1/registrations", json={
        "student_id": student["id"], "course_unit_id": env["cs102"]["id"],
        "academic_year_id": env["ay"]["id"], "semester_id": env["sem1"]["id"],
    }).json()["data"]
    r3 = client.post("/api/v1/registrations", json={
        "student_id": student["id"], "course_unit_id": env["cs103"]["id"],
        "academic_year_id": env["ay"]["id"], "semester_id": env["sem1"]["id"],
    }).json()["data"]

    # Pass CS101 (85%) and CS102 (82%), but miss CS103 due to hospitalization -> apply for Special Exam
    for rid, mark in ((r1["id"], 85.0), (r2["id"], 82.0)):
        res = client.post("/api/v1/results", json={"course_registration_id": rid, "total_marks": mark}).json()["data"]
        client.post(f"/api/v1/results/{res['id']}/publish")

    special_app = client.post("/api/v1/exams/special/apply", json={
        "student_id": student["id"],
        "course_registration_id": r3["id"],
        "reason": "Hospitalized during main examination week",
        "supporting_document_ref": "MED-CERT-2025-884",
    }).json()["data"]
    assert special_app["status"] == "APPLIED"

    # Dean approves Special Exam -> creates SPECIAL_EXAM registration
    reviewed = client.post(f"/api/v1/exams/special/{special_app['id']}/review", json={
        "approve": True,
        "reviewed_by": "DEAN_SCI",
        "review_notes": "Verified medical report; approved for special sitting.",
        "target_semester_id": env["sem2"]["id"],
    }).json()["data"]
    assert reviewed["status"] == "APPROVED"
    special_reg_id = reviewed["special_registration_id"]
    assert special_reg_id is not None

    # Progression while Special Exam is pending -> SPECIAL_EXAM_PENDING (blocked from Year 2)
    prog_pending = client.post(f"/api/v1/progression/evaluate/{student['id']}", json={
        "academic_year_id": env["ay"]["id"],
        "semester_id": env["sem1"]["id"],
        "advance_study_year": True,
    }).json()["data"]
    assert prog_pending["outcome"] == "SPECIAL_EXAM_PENDING"
    assert client.get(f"/api/v1/students/{student['id']}").json()["data"]["current_study_year"] == 1

    # Sit Special Exam -> scores 88% -> UNCAPPED 88% Grade A!
    special_res = client.post("/api/v1/results", json={
        "course_registration_id": special_reg_id,
        "total_marks": 88.0,
    }).json()["data"]
    assert special_res["sitting_type"] == "SPECIAL"
    assert special_res["total_marks"] == 88.0
    assert special_res["is_capped"] is False
    assert special_res["grade"] == "A"
    client.post(f"/api/v1/results/{special_res['id']}/publish")

    # Progression now succeeds -> advances to Year 2!
    prog_y2 = client.post(f"/api/v1/progression/evaluate/{student['id']}", json={
        "academic_year_id": env["ay"]["id"],
        "semester_id": env["sem2"]["id"],
        "advance_study_year": True,
    }).json()["data"]
    assert prog_y2["outcome"] == "PROGRESSED"
    assert client.get(f"/api/v1/students/{student['id']}").json()["data"]["current_study_year"] == 2

    # Complete Year 2 course CS201 (90% -> A)
    r4 = client.post("/api/v1/registrations", json={
        "student_id": student["id"], "course_unit_id": env["cs201"]["id"],
        "academic_year_id": env["ay"]["id"], "semester_id": env["sem2"]["id"],
    }).json()["data"]
    res4 = client.post("/api/v1/results", json={"course_registration_id": r4["id"], "total_marks": 90.0}).json()["data"]
    client.post(f"/api/v1/results/{res4['id']}/publish")

    # Final progression -> COMPLETED
    prog_final = client.post(f"/api/v1/progression/evaluate/{student['id']}", json={
        "academic_year_id": env["ay"]["id"],
        "semester_id": env["sem2"]["id"],
        "advance_study_year": True,
    }).json()["data"]
    assert prog_final["outcome"] == "COMPLETED"

    # Degree Classification -> First Class Honours
    cls = client.get(f"/api/v1/students/{student['id']}/classification").json()["data"]
    assert cls["classification"] == "First Class Honours"
    assert cls["is_final"] is True

    # Issue Tuition Invoice (Decimal)
    inv = client.post("/api/v1/fees/invoices", json={
        "student_id": student["id"],
        "academic_year_id": env["ay"]["id"],
        "semester_id": env["sem1"]["id"],
        "items": [
            {"category": "TUITION", "description": "Annual Tuition", "amount": "1500000.00"},
            {"category": "EXAMINATION", "description": "Exam Fee", "amount": "100000.00"},
        ],
    }).json()["data"]
    assert inv["total_amount"] == "1600000.00"

    # Partial payment (1,000,000) -> NOT financially cleared
    pmt1 = client.post("/api/v1/fees/payments", json={
        "student_id": student["id"],
        "invoice_id": inv["id"],
        "transaction_reference": "BANK-REF-001",
        "amount_paid": "1000000.00",
        "payment_method": "BANK_TRANSFER",
    })
    assert pmt1.status_code == status.HTTP_201_CREATED

    # Duplicate payment reference must be rejected (409)
    dup_pmt = client.post("/api/v1/fees/payments", json={
        "student_id": student["id"],
        "invoice_id": inv["id"],
        "transaction_reference": "BANK-REF-001",
        "amount_paid": "100000.00",
        "payment_method": "BANK_TRANSFER",
    })
    assert dup_pmt.status_code == status.HTTP_409_CONFLICT

    # Graduation check while fees are unpaid -> CONDITIONAL (academically cleared, financially blocked!)
    grad_unpaid = client.get(f"/api/v1/students/{student['id']}/graduation-eligibility").json()["data"]
    assert grad_unpaid["academic_clearance"] is True
    assert grad_unpaid["financial_clearance"] is False
    assert grad_unpaid["eligibility_status"] == "CONDITIONAL"

    # Pay remaining 600,000 -> Financially cleared!
    assert client.post("/api/v1/fees/payments", json={
        "student_id": student["id"],
        "invoice_id": inv["id"],
        "transaction_reference": "BANK-REF-002",
        "amount_paid": "600000.00",
        "payment_method": "MOBILE_MONEY",
    }).status_code == status.HTTP_201_CREATED

    fc = client.get(f"/api/v1/students/{student['id']}/financial-clearance").json()["data"]
    assert fc["is_financially_cleared"] is True

    # Graduation check now -> ELIGIBLE!
    grad_paid = client.get(f"/api/v1/students/{student['id']}/graduation-eligibility").json()["data"]
    assert grad_paid["academic_clearance"] is True
    assert grad_paid["financial_clearance"] is True
    assert grad_paid["eligibility_status"] == "ELIGIBLE"
    assert grad_paid["degree_classification"] == "First Class Honours"

    # Verify Official Transcript, Reports & Real-Time Audit Events
    transcript = client.get(f"/api/v1/students/{student['id']}/transcript").json()["data"]
    assert transcript["cumulative_summary"]["degree_classification"] == "First Class Honours"
    assert transcript["institution_hierarchy"]["school_or_faculty"] == "School of Computing and Informatics"

    assert client.get("/api/v1/reports/academic-performance").status_code == 200
    assert client.get("/api/v1/reports/financial").status_code == 200
    assert client.get("/api/v1/reports/progression").status_code == 200
    assert client.get("/api/v1/reports/graduation").status_code == 200

    recent_events = client.get("/api/v1/events/recent").json()["data"]
    event_types = {e["event_type"] for e in recent_events}
    assert "SCHOOL_CREATED" in event_types
    assert "SPECIAL_EXAM_APPROVED" in event_types
    assert "RESULT_PUBLISHED" in event_types
    assert "PAYMENT_RECORDED" in event_types
    assert "PROGRESSION_EVALUATED" in event_types
    assert "GRADUATION_AUDIT_COMPLETED" in event_types
