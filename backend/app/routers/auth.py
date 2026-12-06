from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.database.models import User, School, IncidentReport
from app.core.security import verify_password, get_password_hash, create_access_token, decode_token
from app.schemas.pydantic_models import (
    LoginRequest, StudentLoginRequest, StudentLookupRequest, StudentLookupResponse,
    StudentActivateRequest, TokenSchema, StudentTokenSchema, UserOut, WeeklyQuotaOut
)
from app.services.audit_service import log_audit_event

WEEKLY_REPORT_LIMIT = 3

router = APIRouter(prefix="/auth", tags=["Authentication"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


def compute_weekly_quota(db: Session, student_user_id: int) -> dict:
    """Computes rolling 7-day report usage and remaining quota for a verified UC Main student."""
    now = datetime.now(timezone.utc)
    window_start = now - timedelta(days=7)
    recent_reports = (
        db.query(IncidentReport)
        .filter(
            IncidentReport.student_user_id == student_user_id,
            IncidentReport.created_at >= window_start,
        )
        .order_by(IncidentReport.created_at.asc())
        .all()
    )
    used = len(recent_reports)
    remaining = max(0, WEEKLY_REPORT_LIMIT - used)
    next_reset = None
    if used >= WEEKLY_REPORT_LIMIT and recent_reports:
        oldest = recent_reports[0].created_at
        if oldest.tzinfo is None:
            oldest = oldest.replace(tzinfo=timezone.utc)
        next_reset = oldest + timedelta(days=7)
    return {
        "weekly_limit": WEEKLY_REPORT_LIMIT,
        "reports_used_this_week": used,
        "reports_remaining_this_week": remaining,
        "next_reset_at": next_reset,
    }


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    payload = decode_token(token)
    if payload is None:
        raise credentials_exception
    user_id_str: str = payload.get("sub")
    if user_id_str is None:
        raise credentials_exception
    try:
        user_id = int(user_id_str)
    except ValueError:
        raise credentials_exception
    
    user = db.query(User).filter(User.user_id == user_id, User.is_active == True).first()
    if user is None:
        raise credentials_exception
    return user


def get_current_student(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> User:
    if current_user.role != "Student":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student School ID authentication is required to submit an incident report."
        )
    school = db.query(School).filter(School.school_id == current_user.school_id).first()
    campus_code = (current_user.campus_code or (school.code if school else "")).upper()
    if campus_code != "UC-MAIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access restricted: Only verified University of Cebu - Main Campus students may submit reports."
        )
    return current_user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: Administrator role required"
        )
    return current_user


@router.post("/student-lookup", response_model=StudentLookupResponse)
def student_lookup(lookup_data: StudentLookupRequest, db: Session = Depends(get_db)):
    """
    LMS-style School ID lookup: verifies student enrollment in the UC Main Registrar roster
    and indicates whether this student needs first-time password activation.
    """
    clean_id = lookup_data.student_id_number.strip().upper()
    user = db.query(User).filter(
        User.role == "Student",
        User.student_id_number == clean_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"School ID '{clean_id}' was not found in the UC Main student database. Please ask the Guidance Office or Admin to add your School ID."
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This student account is currently inactive. Please contact the UC Main Guidance Office."
        )

    school = db.query(School).filter(School.school_id == user.school_id).first()
    campus_code = (user.campus_code or (school.code if school else "")).upper()
    if campus_code != "UC-MAIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Campus Restriction: Only verified University of Cebu - Main Campus students are authorized to access this portal."
        )

    return {
        "student_id_number": user.student_id_number,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "age": user.age,
        "grade_section": user.grade_section,
        "department": user.department,
        "campus_code": campus_code,
        "must_set_password": bool(user.must_set_password),
    }


@router.post("/student-activate", response_model=StudentTokenSchema)
def student_activate(activate_data: StudentActivateRequest, request: Request, db: Session = Depends(get_db)):
    """
    First-time LMS student activation: lets a pre-enrolled UC Main student create
    their personal password on first login, then immediately issues a verified session token.
    """
    clean_id = activate_data.student_id_number.strip().upper()
    user = db.query(User).filter(
        User.role == "Student",
        User.student_id_number == clean_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="School ID not found in the UC Main student roster."
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This student account is inactive. Please contact the UC Main Guidance Office."
        )

    school = db.query(School).filter(School.school_id == user.school_id).first()
    campus_code = (user.campus_code or (school.code if school else "")).upper()
    if campus_code != "UC-MAIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Campus Restriction: Only University of Cebu - Main Campus students may activate accounts here."
        )

    if not user.must_set_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This School ID is already activated. Please sign in with your password."
        )

    user.password_hash = get_password_hash(activate_data.new_password)
    user.must_set_password = False
    db.commit()
    db.refresh(user)

    access_token = create_access_token(
        subject=user.user_id,
        role=user.role,
        department=user.department
    )
    quota = compute_weekly_quota(db, user.user_id)

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="STUDENT_ACTIVATE",
        module="AUTH",
        user_id=user.user_id,
        user_email=user.email,
        ip_address=client_ip,
        details=f"First-time LMS password activation completed for UC Main student ID {clean_id}"
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user,
        "weekly_quota": quota
    }


@router.post("/student-login", response_model=StudentTokenSchema)
def student_login(login_data: StudentLoginRequest, request: Request, db: Session = Depends(get_db)):
    """
    Authenticates a student using their University of Cebu - Main Campus School ID and password.
    Rejects non-UC-Main campus accounts to prevent external spam and troll reports.
    """
    clean_id = login_data.student_id_number.strip().upper()
    user = db.query(User).filter(
        User.role == "Student",
        User.student_id_number == clean_id
    ).first()

    if user and user.must_set_password:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="First-time login detected: please create your new password first using your School ID."
        )

    if not user or not verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid School ID number or password. Please use your official UC Main Campus student credentials.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This student account is inactive. Please contact the UC Main Guidance Office."
        )

    school = db.query(School).filter(School.school_id == user.school_id).first()
    campus_code = (user.campus_code or (school.code if school else "")).upper()
    if campus_code != "UC-MAIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Campus Restriction: Only verified University of Cebu - Main Campus students are authorized to submit reports on this portal."
        )

    access_token = create_access_token(
        subject=user.user_id,
        role=user.role,
        department=user.department
    )
    quota = compute_weekly_quota(db, user.user_id)

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="STUDENT_LOGIN",
        module="AUTH",
        user_id=user.user_id,
        user_email=user.email,
        ip_address=client_ip,
        details=f"Verified UC Main Campus student login (ID: {clean_id}, remaining weekly quota: {quota['reports_remaining_this_week']}/{WEEKLY_REPORT_LIMIT})"
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user,
        "weekly_quota": quota
    }


@router.post("/login", response_model=TokenSchema)
def login(login_data: LoginRequest, request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == login_data.email).first()
    if not user or not verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated. Please contact the administrator."
        )

    access_token = create_access_token(
        subject=user.user_id,
        role=user.role,
        department=user.department
    )

    # Log audit
    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="LOGIN",
        module="AUTH",
        user_id=user.user_id,
        user_email=user.email,
        ip_address=client_ip,
        details=f"Successful login for {user.role} ({user.department})"
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@router.get("/me", response_model=UserOut)
def get_current_user_profile(current_user: User = Depends(get_current_user)):
    return current_user

@router.get("/personas")
def get_available_personas(db: Session = Depends(get_db)):
    """
    Returns pre-configured demo staff accounts for one-click UI role switching.
    """
    users = db.query(User).filter(User.is_active == True, User.role != "Student").all()
    personas = []
    for u in users:
        personas.append({
            "user_id": u.user_id,
            "name": f"{u.first_name} {u.last_name}",
            "email": u.email,
            "role": u.role,
            "department": u.department,
            "school_id": u.school_id
        })
    return personas
