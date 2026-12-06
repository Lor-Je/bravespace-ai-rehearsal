import csv
import io
import secrets
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.database.models import User, AuditLog, School
from app.schemas.pydantic_models import (
    UserCreate, UserUpdate, UserOut, AuditLogOut, SystemSettingsSchema,
    StudentCreate, StudentBulkImportRequest
)
from app.routers.auth import get_current_user, require_admin
from app.core.security import get_password_hash
from app.core.config import settings, BASE_DIR
from app.services.audit_service import log_audit_event

router = APIRouter(prefix="/admin", tags=["System Administration & Staff Management"])

# --- Staff Management CRUD ---
@router.get("/staff", response_model=List[UserOut])
def list_staff(
    department: Optional[str] = Query(None),
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    query = db.query(User).filter(User.role != "Student")
    if department and department != "All":
        query = query.filter(User.department == department)
    return query.order_by(User.created_at.desc()).all()

@router.post("/staff", response_model=UserOut)
def create_staff_account(
    staff_in: UserCreate,
    request: Request,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    existing = db.query(User).filter(User.email == staff_in.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A staff account with this email already exists."
        )

    new_user = User(
        school_id=staff_in.school_id or 1,
        first_name=staff_in.first_name,
        last_name=staff_in.last_name,
        email=staff_in.email,
        password_hash=get_password_hash(staff_in.password),
        role=staff_in.role,
        department=staff_in.department,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="CREATE_STAFF",
        module="STAFF_MANAGEMENT",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Created {new_user.role} account for {new_user.email} ({new_user.department})"
    )

    return new_user

@router.put("/staff/{user_id}", response_model=UserOut)
def update_staff_account(
    user_id: int,
    staff_update: UserUpdate,
    request: Request,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Staff user not found")

    if staff_update.first_name:
        user.first_name = staff_update.first_name
    if staff_update.last_name:
        user.last_name = staff_update.last_name
    if staff_update.role:
        user.role = staff_update.role
    if staff_update.department:
        user.department = staff_update.department
    if staff_update.is_active is not None:
        user.is_active = staff_update.is_active
    if staff_update.password:
        user.password_hash = get_password_hash(staff_update.password)

    db.commit()
    db.refresh(user)

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="UPDATE_STAFF",
        module="STAFF_MANAGEMENT",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Updated profile for staff member {user.email}"
    )

    return user


# --- Student Registrar Roster Management (LMS Sync / Manual Add / CSV Import) ---
def _resolve_school_id(db: Session, campus_code: str) -> int:
    clean_code = (campus_code or "UC-MAIN").strip().upper()
    school = db.query(School).filter(School.code == clean_code).first()
    if school:
        return school.school_id
    fallback = db.query(School).filter(School.code == "UC-MAIN").first() or db.query(School).first()
    return fallback.school_id if fallback else 1


@router.get("/students", response_model=List[UserOut])
def list_students(
    search: Optional[str] = Query(None),
    department: Optional[str] = Query(None),
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    query = db.query(User).filter(User.role == "Student")
    if department and department != "All":
        query = query.filter(User.department == department)
    students = query.order_by(User.created_at.desc()).all()
    if search and search.strip():
        q = search.strip().lower()
        students = [
            s for s in students
            if q in (s.student_id_number or "").lower()
            or q in f"{s.first_name} {s.last_name}".lower()
            or q in (s.grade_section or "").lower()
        ]
    return students


@router.post("/students", response_model=UserOut)
def create_student_record(
    student_in: StudentCreate,
    request: Request,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Pre-enrolls a student into the UC Main Registrar roster (no password needed from admin).
    On first login with their School ID, the student will be prompted to create their password.
    """
    clean_id = student_in.student_id_number.strip().upper()
    if not clean_id:
        raise HTTPException(status_code=400, detail="Student School ID number is required.")

    existing = db.query(User).filter(User.student_id_number == clean_id).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Student School ID '{clean_id}' is already registered in the roster."
        )

    campus_code = (student_in.campus_code or "UC-MAIN").strip().upper()
    school_id = _resolve_school_id(db, campus_code)
    student_email = f"{clean_id.lower()}@uc.edu.ph"
    if db.query(User).filter(User.email == student_email).first():
        student_email = f"{clean_id.lower()}.{secrets.token_hex(2)}@uc.edu.ph"

    new_student = User(
        school_id=school_id,
        first_name=student_in.first_name.strip(),
        last_name=student_in.last_name.strip(),
        email=student_email,
        password_hash=get_password_hash(secrets.token_urlsafe(24)),
        role="Student",
        department=student_in.department or "College_OSA",
        student_id_number=clean_id,
        age=student_in.age,
        grade_section=student_in.grade_section.strip(),
        campus_code=campus_code,
        must_set_password=True,
        is_active=True,
    )
    db.add(new_student)
    db.commit()
    db.refresh(new_student)

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="ADD_STUDENT",
        module="STAFF_MANAGEMENT",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Enrolled student ID {clean_id} ({new_student.first_name} {new_student.last_name}, {new_student.grade_section}, {campus_code}) — pending first-time password setup"
    )
    return new_student


@router.post("/students/import-csv")
def import_students_csv(
    payload: StudentBulkImportRequest,
    request: Request,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Bulk imports students from Registrar CSV text.
    Expected columns: student_id_number,first_name,last_name,age,year_course,department,campus_code
    """
    raw = (payload.csv_text or "").strip()
    if not raw:
        raise HTTPException(status_code=400, detail="CSV data is empty.")

    reader = csv.DictReader(io.StringIO(raw))
    imported = []
    skipped = []

    for row_idx, row in enumerate(reader, start=2):
        # Normalize header keys
        norm = {(k or "").strip().lower(): (v or "").strip() for k, v in row.items()}
        sid = (norm.get("student_id_number") or norm.get("school_id") or norm.get("id") or "").upper()
        fname = norm.get("first_name") or ""
        lname = norm.get("last_name") or ""
        year_course = norm.get("year_course") or norm.get("grade_section") or norm.get("course") or "BSIT 1st Year"
        dept_raw = norm.get("department") or ""
        if dept_raw not in ("K12_BasicEd", "College_OSA"):
            dept_raw = "K12_BasicEd" if "grade" in year_course.lower() else "College_OSA"
        campus = (norm.get("campus_code") or "UC-MAIN").upper()
        age_val = None
        if norm.get("age"):
            try:
                age_val = int(norm["age"])
            except ValueError:
                age_val = None

        if not sid or not fname or not lname:
            skipped.append({"row": row_idx, "student_id_number": sid or "N/A", "reason": "Missing ID or name"})
            continue

        if db.query(User).filter(User.student_id_number == sid).first():
            skipped.append({"row": row_idx, "student_id_number": sid, "reason": "Already enrolled"})
            continue

        email = f"{sid.lower()}@uc.edu.ph"
        if db.query(User).filter(User.email == email).first():
            email = f"{sid.lower()}.{secrets.token_hex(2)}@uc.edu.ph"

        student = User(
            school_id=_resolve_school_id(db, campus),
            first_name=fname,
            last_name=lname,
            email=email,
            password_hash=get_password_hash(secrets.token_urlsafe(24)),
            role="Student",
            department=dept_raw,
            student_id_number=sid,
            age=age_val,
            grade_section=year_course,
            campus_code=campus,
            must_set_password=True,
            is_active=True,
        )
        db.add(student)
        imported.append(sid)

    db.commit()

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="IMPORT_STUDENTS_CSV",
        module="STAFF_MANAGEMENT",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Bulk imported {len(imported)} UC students from Registrar CSV ({len(skipped)} skipped)"
    )

    return {
        "imported_count": len(imported),
        "skipped_count": len(skipped),
        "imported_ids": imported,
        "skipped": skipped,
    }


@router.post("/students/{user_id}/reset-password", response_model=UserOut)
def reset_student_first_time_password(
    user_id: int,
    request: Request,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Resets a student back to First-Time Login so they can choose a new password via School ID."""
    user = db.query(User).filter(User.user_id == user_id, User.role == "Student").first()
    if not user:
        raise HTTPException(status_code=404, detail="Student record not found")

    user.password_hash = get_password_hash(secrets.token_urlsafe(24))
    user.must_set_password = True
    db.commit()
    db.refresh(user)

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="RESET_STUDENT_PASSWORD",
        module="STAFF_MANAGEMENT",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Reset student ID {user.student_id_number} to First-Time Password Setup mode"
    )
    return user

# --- Audit Logs Viewer ---
@router.get("/audit-logs", response_model=List[AuditLogOut])
def get_audit_logs(
    module: Optional[str] = Query(None),
    limit: int = Query(50, le=200),
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    query = db.query(AuditLog)
    if module and module != "All":
        query = query.filter(AuditLog.module == module)
    
    return query.order_by(AuditLog.timestamp.desc()).limit(limit).all()

# --- Module 6.6: Institutional System Settings Configuration ---
_system_settings = {
    "academic_year": "SY 2025-2026",
    "academic_term": "1st Semester",
    "calendar_start_date": "2025-08-15",
    "calendar_end_date": "2026-06-30",
    "critical_alert_notifications": True,
    "counselor_email_alerts": True,
    "sms_hotline_relay": False,
    "sla_response_threshold_hours": 4,
    "department_tags": ["K12_BasicEd", "College_OSA", "Senior_High", "Maritime_College"],
    "gemini_api_key": settings.GEMINI_API_KEY,
    "gemini_model": settings.GEMINI_MODEL
}

@router.get("/settings", response_model=SystemSettingsSchema)
def get_system_settings(
    current_user: User = Depends(require_admin)
):
    """Module 6.6: Institutional configuration panel for adjusting school calendar dates, notification preferences, and department tags."""
    _system_settings["gemini_api_key"] = settings.GEMINI_API_KEY
    _system_settings["gemini_model"] = settings.GEMINI_MODEL
    return _system_settings

@router.put("/settings", response_model=SystemSettingsSchema)
def update_system_settings(
    settings_in: SystemSettingsSchema,
    request: Request,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Module 6.6: Update system configuration with audit tracking and Gemini API integration."""
    global _system_settings
    _system_settings = settings_in.model_dump()
    
    if settings_in.gemini_api_key is not None:
        settings.GEMINI_API_KEY = settings_in.gemini_api_key.strip()
        settings.GEMINI_MODEL = settings_in.gemini_model or "gemini-flash-lite-latest"
        # Write to .env file for persistence across server restarts
        try:
            env_path = BASE_DIR / ".env"
            with open(env_path, "w", encoding="utf-8") as f:
                f.write(f"GEMINI_API_KEY={settings.GEMINI_API_KEY}\n")
                f.write(f"GEMINI_MODEL={settings.GEMINI_MODEL}\n")
        except Exception as e:
            print(f"[Admin Settings Warning]: Could not persist to .env: {e}")
    
    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="UPDATE_SYSTEM_SETTINGS",
        module="SYSTEM_ADMINISTRATION",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Updated institutional system settings: {settings_in.academic_year}, Gemini Multimodal AI configured: {bool(settings_in.gemini_api_key)}"
    )
    
    return _system_settings

