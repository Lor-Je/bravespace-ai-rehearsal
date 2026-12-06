import random
import string
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.database.models import IncidentReport, AITriage, Case, Evidence, School, CaseMessage, User
from app.schemas.pydantic_models import (
    ReportCreate, ReportSubmitResponse, PublicReportStatusOut,
    CaseMessageCreate, CaseMessageOut, VoluntaryDisclosureRequest, WeeklyQuotaOut
)
from app.routers.auth import get_current_student, compute_weekly_quota, WEEKLY_REPORT_LIMIT
from app.services.ai_triage import analyze_incident_report
from app.services.audit_service import log_audit_event

router = APIRouter(prefix="/reports", tags=["Anonymous Reports & Public Tracker"])

def generate_anonymous_token() -> str:
    """Generates a randomized 10-char tracking token like BSA-2026-X8K92"""
    year = datetime.now().year
    suffix = ''.join(random.choices(string.ascii_uppercase + string.digits, k=5))
    return f"BSA-{year}-{suffix}"

@router.get("/schools")
def list_schools(db: Session = Depends(get_db)):
    """List available schools for report submission picker"""
    schools = db.query(School).all()
    return [{"school_id": s.school_id, "name": s.name, "code": s.code, "address": s.address} for s in schools]

@router.get("/quota", response_model=WeeklyQuotaOut)
def get_student_weekly_quota(
    current_student: User = Depends(get_current_student),
    db: Session = Depends(get_db)
):
    """Returns the verified UC Main Campus student's remaining weekly report quota (max 3 per 7 days)."""
    return compute_weekly_quota(db, current_student.user_id)


@router.post("", response_model=ReportSubmitResponse)
def submit_anonymous_report(
    report_in: ReportCreate,
    request: Request,
    current_student: User = Depends(get_current_student),
    db: Session = Depends(get_db)
):
    """
    Verified UC Main Campus Pseudonymous Bullying Intake Endpoint.
    Requires UC Main Campus School ID authentication and enforces a strict 3-reports-per-week limit.
    Identity remains shielded from counselors and peers under RA 10173 until voluntary disclosure.
    """
    # Enforce 3-reports-per-week rolling 7-day limit
    quota = compute_weekly_quota(db, current_student.user_id)
    if quota["reports_remaining_this_week"] <= 0:
        reset_str = (
            quota["next_reset_at"].strftime("%B %d, %Y at %I:%M %p UTC")
            if quota["next_reset_at"]
            else "7 days from your first report"
        )
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=(
                f"Weekly report limit reached ({WEEKLY_REPORT_LIMIT} reports per 7 days). "
                f"To protect counselors from spam floods, you can submit again after {reset_str}. "
                "For urgent life-threatening emergencies, please use Emergency Hotlines or Campus Security immediately."
            ),
        )

    # Strictly scope report to University of Cebu - Main Campus
    uc_main = db.query(School).filter(School.code == "UC-MAIN").first()
    if not uc_main:
        uc_main = db.query(School).filter(School.school_id == current_student.school_id).first()
    if not uc_main:
        uc_main = db.query(School).first()
        if not uc_main:
            uc_main = School(name="University of Cebu - Main Campus", code="UC-MAIN")
            db.add(uc_main)
            db.commit()
            db.refresh(uc_main)
    report_in.school_id = uc_main.school_id

    # Generate unique tracking token
    token = generate_anonymous_token()
    while db.query(IncidentReport).filter(IncidentReport.anonymous_token == token).first():
        token = generate_anonymous_token()

    # Determine date of incident
    date_val = report_in.date_of_incident or datetime.now().strftime("%Y-%m-%d")

    # Create Incident Report (linked to verified UC Main student_user_id for weekly rate-limiting)
    report = IncidentReport(
        school_id=report_in.school_id,
        student_user_id=current_student.user_id,
        anonymous_token=token,
        title=report_in.title or f"Incident at {report_in.location}",
        description=report_in.description,
        bullying_type=report_in.bullying_type,
        location=report_in.location,
        frequency=report_in.frequency,
        date_of_incident=date_val,
        educational_level=report_in.educational_level,
        status="TRIAGED"
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    # Link any previously uploaded evidence
    has_image_evidence = False
    image_paths = []
    if report_in.evidence_ids:
        for ev_id in report_in.evidence_ids:
            ev = db.query(Evidence).filter(Evidence.evidence_id == ev_id).first()
            if ev:
                ev.report_id = report.report_id
                has_image_evidence = True
                if ev.file_path:
                    image_paths.append(str(ev.file_path))
        db.commit()

    # Execute Multimodal AI Triage Engine
    triage_results = analyze_incident_report(
        description=report.description,
        bullying_type=report.bullying_type,
        location=report.location,
        frequency=report.frequency,
        educational_level=report.educational_level,
        has_image_evidence=has_image_evidence,
        image_paths=image_paths
    )

    # Save AI Triage record
    ai_triage = AITriage(
        report_id=report.report_id,
        severity_level=triage_results["severity_level"],
        threat_score=triage_results["threat_score"],
        credibility_score=triage_results.get("credibility_score", 85),
        authenticity_assessment=triage_results.get("authenticity_assessment", "High Reliability"),
        image_authenticity=triage_results.get("image_authenticity", "AUTHENTIC_CAPTURE"),
        web_forensics_notes=triage_results.get("web_forensics_notes", None),
        sentiment_score=triage_results["sentiment_score"],
        text_analysis=triage_results["text_analysis"],
        image_analysis=triage_results["image_analysis"],
        categorization=triage_results["categorization"],
        confidence_score=triage_results["confidence_score"],
        routed_department=triage_results["routed_department"],
        reasoning=triage_results["reasoning"],
        recommended_actions=triage_results["recommended_actions"]
    )
    db.add(ai_triage)

    # Automatically assign to a counselor in that department if available
    designated_counselor = db.query(User).filter(
        User.department == triage_results["routed_department"],
        User.role == "Counselor",
        User.is_active == True
    ).first()

    # Determine Initial Status (Auto-Quarantine low-credibility/troll reports)
    credibility = triage_results.get("credibility_score", 85)
    auth_verdict = triage_results.get("authenticity_assessment", "High Reliability")
    is_quarantined = (credibility < 30) or (auth_verdict == "Suspected False / Malicious" and credibility < 40)

    if is_quarantined:
        initial_status = "QUARANTINED"
        case_note_text = (
            f"[AI Automated Spam Quarantine]: Isolated due to low credibility index ({credibility}/100, "
            f"Verdict: {auth_verdict}). Flagged as potential troll/prank content. Preserved in compliance audit quarantine."
        )
    else:
        initial_status = "ACTIVE" if designated_counselor else "PENDING"
        case_note_text = f"Auto-routed to {triage_results['routed_department']}. AI Severity: {triage_results['severity_level']} (Threat Score {triage_results['threat_score']}/100)."

    # Create Case File
    case_file = Case(
        report_id=report.report_id,
        assigned_counselor_id=designated_counselor.user_id if designated_counselor else None,
        case_status=initial_status,
        case_notes=case_note_text
    )
    db.add(case_file)

    # Initial Welcome message in 2-way anonymous channel
    welcome_msg = CaseMessage(
        report_id=report.report_id,
        sender_type="COUNSELOR",
        sender_name="BraveSpace Triage Desk",
        message_text=f"Your anonymous report has been securely received (Token: {token}). All EXIF metadata was erased. A counselor from {triage_results['routed_department']} has been notified to ensure your safety."
    )
    db.add(welcome_msg)

    db.commit()

    # Log Audit
    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="SUBMIT_ANONYMOUS_REPORT",
        module="INTAKE",
        user_id=None,
        user_email="Student (Anonymous)",
        ip_address=client_ip,
        details=f"Created anonymous report with token {token} ({triage_results['severity_level']} severity)"
    )

    updated_quota = compute_weekly_quota(db, current_student.user_id)

    return {
        "report_id": report.report_id,
        "anonymous_token": token,
        "status": "TRIAGED",
        "message": "Report submitted successfully. Your UC Main enrollment was verified while keeping your identity private.",
        "severity_tier": triage_results["severity_level"],
        "threat_score": triage_results["threat_score"],
        "credibility_score": triage_results.get("credibility_score", 85),
        "authenticity_assessment": triage_results.get("authenticity_assessment", "High Reliability"),
        "categorization": triage_results["categorization"],
        "routed_department": triage_results["routed_department"],
        "reports_remaining_this_week": updated_quota["reports_remaining_this_week"],
        "created_at": report.created_at
    }

@router.get("/status/{token}", response_model=PublicReportStatusOut)
def get_public_case_status(token: str, db: Session = Depends(get_db)):
    """
    Public tracking interface for students using their anonymous 10-char tracking token.
    Provides timeline updates, safety advice, and 2-way communication channel without login.
    """
    clean_token = token.strip().upper()
    report = db.query(IncidentReport).filter(IncidentReport.anonymous_token == clean_token).first()
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Tracking token '{token}' not found. Please verify the code and try again."
        )

    triage = report.ai_triage
    case_file = report.case_file
    counselor_name = None
    if case_file and case_file.assigned_counselor:
        counselor_name = f"{case_file.assigned_counselor.first_name} {case_file.assigned_counselor.last_name}"

    # Build dynamic timeline
    timeline = [
        {
            "step": 1,
            "title": "Report Submitted",
            "description": "Anonymous report safely encrypted and EXIF metadata stripped.",
            "completed": True,
            "timestamp": report.created_at.strftime("%b %d, %Y %I:%M %p")
        },
        {
            "step": 2,
            "title": "AI Multimodal Triage",
            "description": f"Classified under {triage.categorization if triage else 'RA 10627'} (Severity: {triage.severity_level if triage else 'Moderate'}).",
            "completed": True,
            "timestamp": (triage.timestamp if triage else report.created_at).strftime("%b %d, %Y %I:%M %p")
        },
        {
            "step": 3,
            "title": "Counselor Assignment",
            "description": f"Assigned to {counselor_name if counselor_name else 'Child Protection Committee'}.",
            "completed": bool(counselor_name or case_file),
            "timestamp": case_file.opened_at.strftime("%b %d, %Y %I:%M %p") if case_file else None
        },
        {
            "step": 4,
            "title": "Restorative Intervention",
            "description": "Pre-conference safety check and restorative mediation circles.",
            "completed": report.status in ["MEDIATION", "AGREEMENT_MONITORING", "RESOLVED", "CLOSED"],
            "timestamp": None
        },
        {
            "step": 5,
            "title": "Resolution & Safety Monitoring",
            "description": "Behavioral Repair Agreement active and safety compliance verified.",
            "completed": report.status in ["RESOLVED", "CLOSED"],
            "timestamp": case_file.resolved_at.strftime("%b %d, %Y %I:%M %p") if (case_file and case_file.resolved_at) else None
        }
    ]

    # Support hotlines for immediate help
    support_hotlines = [
        {"name": "DepEd Child Protection Hotline (Learner Rights)", "number": "1373 / (02) 8637-2306", "available": "24/7 Mon-Sun"},
        {"name": "Bantay Bata Child Helpline", "number": "163", "available": "Toll-Free Nationwide"},
        {"name": "National Center for Mental Health Crisis Hotline", "number": "1553 / 0917-899-8727", "available": "24/7 Toll-Free"},
        {"name": "PNP Women and Children Protection Center (WCPC)", "number": "(02) 8723-0401 loc 5260", "available": "Immediate Law Enforcement"}
    ]

    messages = db.query(CaseMessage).filter(CaseMessage.report_id == report.report_id).order_by(CaseMessage.created_at.asc()).all()

    return {
        "anonymous_token": report.anonymous_token,
        "school_name": report.school.name if report.school else "Designated School",
        "bullying_type": report.bullying_type,
        "location": report.location,
        "frequency": report.frequency,
        "date_of_incident": report.date_of_incident,
        "educational_level": report.educational_level,
        "status": report.status,
        "created_at": report.created_at,
        "severity_level": triage.severity_level if triage else "Moderate",
        "categorization": triage.categorization if triage else "RA 10627 Anti-Bullying",
        "routed_department": triage.routed_department if triage else report.educational_level,
        "assigned_counselor_name": counselor_name,
        "case_status": case_file.case_status if case_file else "PENDING",
        "timeline": timeline,
        "messages": messages,
        "support_hotlines": support_hotlines,
        "ai_chat_active": report.ai_chat_active if report.ai_chat_active is not None else True,
        # Whistleblower voluntary disclosure & staff commitment telemetry
        "is_identity_revealed": report.is_identity_revealed if report.is_identity_revealed is not None else False,
        "preferred_contact_method": report.preferred_contact_method,
        "staff_committed_at": case_file.staff_committed_at if case_file else None,
        "staff_commitment_notes": case_file.staff_commitment_notes if case_file else None,
        "csu_dispatched": case_file.csu_dispatched if (case_file and case_file.csu_dispatched is not None) else False,
        "csu_dispatch_notes": case_file.csu_dispatch_notes if case_file else None,
    }

@router.post("/status/{token}/reveal-identity")
def reveal_whistleblower_identity(
    token: str,
    disc_in: VoluntaryDisclosureRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    """
    Voluntary Disclosure Gate:
    Allows a student whistleblower, when they feel comfortable and safe,
    to securely disclose their identity to the assigned guidance counselor
    under RA 10173 and DepEd Order No. 40 confidentiality safeguards.
    """
    clean_token = token.strip().upper()
    report = db.query(IncidentReport).filter(IncidentReport.anonymous_token == clean_token).first()
    if not report:
        raise HTTPException(status_code=404, detail="Tracking token not found.")

    report.is_identity_revealed = True
    report.revealed_name = disc_in.revealed_name.strip()
    report.revealed_grade_section = disc_in.revealed_grade_section.strip()
    report.revealed_contact = disc_in.revealed_contact.strip() if disc_in.revealed_contact else None
    report.preferred_contact_method = disc_in.preferred_contact_method
    report.revealed_notes = disc_in.revealed_notes.strip() if disc_in.revealed_notes else None
    report.revealed_at = datetime.now(timezone.utc)

    # Post an official confidential system message to the chat feed
    method_label = {
        "DISCREET_CALL_SLIP": "Discreet Call-Slip / Routine Guidance Cover",
        "PRIVATE_SIDE_ROOM": "Private Lunch-Break Side Room Visit (Room 204)",
        "DIRECT_COUNSELOR": "Direct Confidential Counselor Meeting"
    }.get(disc_in.preferred_contact_method, disc_in.preferred_contact_method)

    system_msg = CaseMessage(
        report_id=report.report_id,
        sender_type="SYSTEM",
        sender_name="Child Protection Desk",
        message_text=f"Whistleblower has voluntarily shared their identity with the assigned Licensed Guidance Counselor under the '{method_label}' protective protocol. Information is strictly restricted under RA 10173 (Data Privacy Act)."
    )
    db.add(system_msg)

    # If case notes exist, append a timestamped entry
    if report.case_file:
        existing_notes = report.case_file.case_notes or ""
        report.case_file.case_notes = existing_notes + f"\n[{datetime.now().strftime('%Y-%m-%d %H:%M')}] [CONFIDENTIAL DISCLOSURE]: Whistleblower revealed identity as {report.revealed_name} ({report.revealed_grade_section}). Preferred intake method: {method_label}."

    db.commit()

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="VOLUNTARY_IDENTITY_DISCLOSURE",
        module="INTAKE",
        user_id=None,
        user_email="Whistleblower Disclosure",
        ip_address=client_ip,
        details=f"Token {token}: Whistleblower voluntarily revealed identity to Guidance Counselor under {method_label} protocol."
    )

    return {
        "message": "Identity successfully and securely disclosed to your guidance counselor. You remain protected under DepEd Child Protection protocols.",
        "is_identity_revealed": True,
        "preferred_contact_method": report.preferred_contact_method,
        "revealed_at": report.revealed_at
    }

@router.post("/status/{token}/messages", response_model=CaseMessageOut)
def send_student_followup_message(
    token: str,
    msg_in: CaseMessageCreate,
    db: Session = Depends(get_db)
):
    """
    Allows the student to send an anonymous follow-up note or clarification
    directly to the assigned counselor using their tracking token.
    If AI Companion is active, AI Companion responds empathetically in real time.
    """
    clean_token = token.strip().upper()
    report = db.query(IncidentReport).filter(IncidentReport.anonymous_token == clean_token).first()
    if not report:
        raise HTTPException(status_code=404, detail="Tracking token not found.")

    msg = CaseMessage(
        report_id=report.report_id,
        sender_type="STUDENT",
        sender_name="Anonymous Student",
        message_text=msg_in.message_text
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)

    # If AI Companion is active on this report, generate an empathetic response immediately
    is_active = report.ai_chat_active if report.ai_chat_active is not None else True
    if is_active:
        try:
            from app.services.ai_companion import generate_ai_companion_reply
            generate_ai_companion_reply(report=report, new_student_msg=msg_in.message_text, db=db)
        except Exception as e:
            print(f"[AI Companion Error]: {e}")

    return msg
