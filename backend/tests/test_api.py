import io
import pytest
from fastapi.testclient import TestClient
from PIL import Image
from app.main import app
from app.services.exif_stripper import strip_exif_metadata
from app.services.ai_triage import analyze_incident_report

client = TestClient(app)

def test_health_and_root():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"

    res_root = client.get("/")
    assert res_root.status_code == 200
    assert "BraveSpace AI" in res_root.json()["system"]

def test_exif_metadata_stripping():
    # Create test in-memory image
    test_img = Image.new("RGB", (100, 100), color=(255, 0, 0))
    img_byte_arr = io.BytesIO()
    test_img.save(img_byte_arr, format='JPEG')
    raw_bytes = img_byte_arr.getvalue()

    filename, filepath, summary = strip_exif_metadata(raw_bytes, "test_camera_photo.jpg")
    assert filename.startswith("evidence_")
    assert summary["exif_stripped"] is True
    assert summary["gps_removed"] is True

def test_ai_triage_engine():
    # Critical test
    crit_result = analyze_incident_report(
        description="Senior students threatened to beat me up and stab me with a knife after school.",
        bullying_type="Physical",
        location="Hallway",
        frequency="Ongoing",
        educational_level="K12_BasicEd"
    )
    assert crit_result["severity_level"] in ["Critical", "High"]
    assert "Physical Bullying" in crit_result["categorization"]
    assert crit_result["threat_score"] > 60
    assert "credibility_score" in crit_result
    assert crit_result["credibility_score"] >= 75
    assert crit_result["authenticity_assessment"] in ["High Reliability", "Plausible / Corroborated"]

    # Fake / Troll report test
    fake_result = analyze_incident_report(
        description="lololol asdf prank test fake report haha",
        bullying_type="Verbal",
        location="Hallway",
        frequency="Once",
        educational_level="K12_BasicEd"
    )
    assert fake_result["credibility_score"] < 50
    assert fake_result["authenticity_assessment"] == "Suspected False / Malicious"

    # Cyber test
    cyber_result = analyze_incident_report(
        description="Spreading rumors and doctored pictures on Facebook Messenger group chat.",
        bullying_type="Cyber",
        location="Online",
        frequency="A few times",
        educational_level="K12_BasicEd"
    )
    assert "Cyberbullying" in cyber_result["categorization"]

def test_anonymous_report_submission_and_token_lookup():
    from app.database.connection import SessionLocal
    from app.database.models import User, IncidentReport

    # 1. Unauthenticated report submission must be rejected (401)
    payload = {
        "school_id": 1,
        "title": "Incident at Library stairs",
        "description": "Two classmates are calling me names and threatening to hide my backpack every morning.",
        "bullying_type": "Verbal",
        "location": "Classroom",
        "frequency": "Ongoing",
        "educational_level": "K12_BasicEd"
    }
    unauth_res = client.post("/api/v1/reports", json=payload)
    assert unauth_res.status_code == 401

    # 2. Non-UC-Main Campus student (UC Banilad) must be blocked (403)
    banilad_res = client.post("/api/v1/auth/student-login", json={
        "student_id_number": "24909999",
        "password": "StudentPass123!"
    })
    assert banilad_res.status_code == 403

    # Clear any prior test reports for student 23804800 using ORM cascade so no orphan rows remain
    db = SessionLocal()
    student = db.query(User).filter(User.student_id_number == "23804800").first()
    if student:
        for rep in db.query(IncidentReport).filter(IncidentReport.student_user_id == student.user_id).all():
            db.delete(rep)
        db.commit()
    db.close()

    # 3. Verified UC Main Campus student login
    login_res = client.post("/api/v1/auth/student-login", json={
        "student_id_number": "23804800",
        "password": "StudentPass123!"
    })
    assert login_res.status_code == 200
    login_data = login_res.json()
    assert login_data["user"]["student_id_number"] == "23804800"
    assert login_data["weekly_quota"]["weekly_limit"] == 3
    assert login_data["weekly_quota"]["reports_remaining_this_week"] == 3
    student_headers = {"Authorization": f"Bearer {login_data['access_token']}"}

    # Student JWT must NOT be allowed to access counselor /cases endpoint
    forbidden_cases = client.get("/api/v1/cases", headers=student_headers)
    assert forbidden_cases.status_code == 403

    # 4. Submit 1st report (succeeds, 2 remaining)
    res = client.post("/api/v1/reports", json=payload, headers=student_headers)
    assert res.status_code == 200
    data = res.json()
    assert "anonymous_token" in data
    assert data["anonymous_token"].startswith("BSA-")
    assert data["reports_remaining_this_week"] == 2
    token = data["anonymous_token"]

    # 5. Submit 2nd and 3rd reports (succeed), then 4th report must be blocked with 429
    res2 = client.post("/api/v1/reports", json=payload, headers=student_headers)
    assert res2.status_code == 200
    assert res2.json()["reports_remaining_this_week"] == 1

    res3 = client.post("/api/v1/reports", json=payload, headers=student_headers)
    assert res3.status_code == 200
    assert res3.json()["reports_remaining_this_week"] == 0

    res4 = client.post("/api/v1/reports", json=payload, headers=student_headers)
    assert res4.status_code == 429

    # Lookup by token
    res_status = client.get(f"/api/v1/reports/status/{token}")
    assert res_status.status_code == 200
    status_data = res_status.json()
    assert status_data["anonymous_token"] == token
    assert len(status_data["timeline"]) == 5
    assert len(status_data["support_hotlines"]) > 0

    # Send anonymous message
    msg_payload = {"sender_type": "STUDENT", "message_text": "Here is an additional note: they were wearing red jackets."}
    res_msg = client.post(f"/api/v1/reports/status/{token}/messages", json=msg_payload)
    assert res_msg.status_code == 200
    assert res_msg.json()["sender_type"] == "STUDENT"

    # Clean up test reports for 23804800 using ORM cascade so demo account stays fresh with 3/3 quota
    db = SessionLocal()
    student = db.query(User).filter(User.student_id_number == "23804800").first()
    if student:
        for rep in db.query(IncidentReport).filter(IncidentReport.student_user_id == student.user_id).all():
            db.delete(rep)
        db.commit()
    db.close()

def test_counselor_auth_and_case_management():
    # Login as K12 counselor
    login_res = client.post("/api/v1/auth/login", json={
        "email": "counselor.k12@bravespace.edu",
        "password": "CounselorPass123!"
    })
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Get cases
    cases_res = client.get("/api/v1/cases", headers=headers)
    assert cases_res.status_code == 200
    cases_list = cases_res.json()
    assert len(cases_list) > 0

    first_case_id = cases_list[0]["case_id"]

    # Get case details
    detail_res = client.get(f"/api/v1/cases/{first_case_id}", headers=headers)
    assert detail_res.status_code == 200
    assert detail_res.json()["case_id"] == first_case_id

    # Test Pre-Conference submission
    pre_res = client.post(
        f"/api/v1/restorative/cases/{first_case_id}/pre-conference",
        headers=headers,
        json={
            "victim_readiness": 4,
            "offender_accountability": 4,
            "power_imbalance_safe": True,
            "voluntary_consent": True,
            "pre_conference_notes": "Both parties screened and ready for mediated dialogue."
        }
    )
    assert pre_res.status_code == 200

    # Test Dismiss Case as False / Unsubstantiated
    dismiss_res = client.post(
        f"/api/v1/cases/{first_case_id}/dismiss",
        headers=headers,
        json={
            "dismissal_reason": "Prank / Unsubstantiated Report",
            "dismissal_notes": "Identified as meme submission with no corroborating evidence."
        }
    )
    assert dismiss_res.status_code == 200
    assert dismiss_res.json()["case_status"] == "DISMISSED"

def test_admin_and_compliance():
    # Login as Admin
    admin_res = client.post("/api/v1/auth/login", json={
        "email": "admin@bravespace.edu",
        "password": "AdminPass123!"
    })
    assert admin_res.status_code == 200
    token = admin_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Analytics
    analytics_res = client.get("/api/v1/compliance/analytics", headers=headers)
    assert analytics_res.status_code == 200
    assert analytics_res.json()["total_reports"] >= 4

    # Staff list
    staff_res = client.get("/api/v1/admin/staff", headers=headers)
    assert staff_res.status_code == 200
    assert len(staff_res.json()) >= 3

    # Audit logs
    audit_res = client.get("/api/v1/admin/audit-logs", headers=headers)
    assert audit_res.status_code == 200
    assert len(audit_res.json()) > 0


def test_lms_student_roster_and_first_time_activation():
    from app.database.connection import SessionLocal
    from app.database.models import User

    # 1. Admin logs in and adds a new UC Main student (Name, Age, Year & Course — no password set)
    admin_res = client.post("/api/v1/auth/login", json={
        "email": "admin@bravespace.edu",
        "password": "AdminPass123!"
    })
    assert admin_res.status_code == 200
    admin_headers = {"Authorization": f"Bearer {admin_res.json()['access_token']}"}

    test_sid = "23991234"
    # Clean up if left from a previous test run
    db = SessionLocal()
    old = db.query(User).filter(User.student_id_number.in_([test_sid, "23991235"])).all()
    for o in old:
        db.delete(o)
    db.commit()
    db.close()

    add_res = client.post("/api/v1/admin/students", headers=admin_headers, json={
        "student_id_number": test_sid,
        "first_name": "Alex",
        "last_name": "Rivera",
        "age": 20,
        "grade_section": "BSIT 4th Year - Section A",
        "department": "College_OSA",
        "campus_code": "UC-MAIN"
    })
    assert add_res.status_code == 200
    added = add_res.json()
    assert added["student_id_number"] == test_sid
    assert added["age"] == 20
    assert added["must_set_password"] is True

    # 2. Bulk CSV import
    csv_res = client.post("/api/v1/admin/students/import-csv", headers=admin_headers, json={
        "csv_text": "student_id_number,first_name,last_name,age,year_course,department,campus_code\n23991235,Nina,Lopez,19,BSCS 2nd Year,College_OSA,UC-MAIN"
    })
    assert csv_res.status_code == 200
    assert csv_res.json()["imported_count"] == 1

    # 3. Student lookup pulls pre-loaded Registrar info and detects First-Time Login
    lookup_res = client.post("/api/v1/auth/student-lookup", json={"student_id_number": test_sid})
    assert lookup_res.status_code == 200
    profile = lookup_res.json()
    assert profile["first_name"] == "Alex"
    assert profile["age"] == 20
    assert profile["grade_section"] == "BSIT 4th Year - Section A"
    assert profile["must_set_password"] is True

    # 4. Student activates by setting their own password on first login
    act_res = client.post("/api/v1/auth/student-activate", json={
        "student_id_number": test_sid,
        "new_password": "MyNewSecurePass2026!"
    })
    assert act_res.status_code == 200
    assert act_res.json()["user"]["must_set_password"] is False
    assert act_res.json()["weekly_quota"]["reports_remaining_this_week"] == 3

    # 5. Subsequent lookup shows activated, and login works with the new password
    lookup2 = client.post("/api/v1/auth/student-lookup", json={"student_id_number": test_sid})
    assert lookup2.status_code == 200
    assert lookup2.json()["must_set_password"] is False

    login2 = client.post("/api/v1/auth/student-login", json={
        "student_id_number": test_sid,
        "password": "MyNewSecurePass2026!"
    })
    assert login2.status_code == 200

    # Clean up test students
    db = SessionLocal()
    for o in db.query(User).filter(User.student_id_number.in_([test_sid, "23991235"])).all():
        db.delete(o)
    db.commit()
    db.close()
