from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.database.connection import get_db
from app.database.models import Case, IncidentReport, AITriage, Evidence, User, School, MediationSession, BehavioralAgreement, CaseMessage
from app.schemas.pydantic_models import (
    CaseDetailOut, CaseUpdateStatus, AssignCounselorRequest,
    CaseMessageCreate, CaseMessageOut, StaffCommitmentRequest, CSUDispatchRequest,
    CaseDismissRequest
)
from app.routers.auth import get_current_user
from app.services.audit_service import log_audit_event

router = APIRouter(prefix="/cases", tags=["Case Management"])

@router.get("")
def list_cases(
    department: Optional[str] = Query(None, description="K12_BasicEd, College_OSA, or All"),
    severity: Optional[str] = Query(None, description="Critical, High, Moderate, Low"),
    status_filter: Optional[str] = Query(None, alias="status"),
    tab: Optional[str] = Query(None, description="'docket' or 'quarantine'"),
    search: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Retrieves filtered case queue prioritized by AI severity score.
    Counselors strictly see their department unless Admin or explicitly requested.
    Low-credibility troll reports are quarantined to shield the active docket.
    """
    if current_user.role == "Student":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: Guidance Counselor or Administrator role required."
        )

    query = db.query(Case).join(IncidentReport).outerjoin(AITriage)

    # Department filtering
    if current_user.role == "Counselor" and current_user.department in ["K12_BasicEd", "College_OSA"]:
        # Counselors strictly see cases within their statutory jurisdiction (DepEd RA 10627 for K12, OSA for College)
        query = query.filter(IncidentReport.educational_level == current_user.department)
    elif department and department != "All":
        query = query.filter(IncidentReport.educational_level == department)

    # Quarantine vs Active Docket segregation
    if tab == "quarantine" or status_filter == "QUARANTINED":
        query = query.filter(Case.case_status == "QUARANTINED")
    elif not status_filter or status_filter == "All":
        # By default in active docket, exclude QUARANTINED so counselor is shielded from troll spam
        query = query.filter(Case.case_status != "QUARANTINED")
    elif status_filter and status_filter != "All":
        query = query.filter(Case.case_status == status_filter)

    # Severity filtering
    if severity and severity != "All":
        query = query.filter(AITriage.severity_level == severity)

    # Search filter
    if search:
        search_fmt = f"%{search}%"
        query = query.filter(
            or_(
                IncidentReport.anonymous_token.ilike(search_fmt),
                IncidentReport.title.ilike(search_fmt),
                IncidentReport.description.ilike(search_fmt),
                IncidentReport.location.ilike(search_fmt),
                AITriage.categorization.ilike(search_fmt)
            )
        )

    # Order by Critical threat severity first, then newest
    cases = query.order_by(
        AITriage.threat_score.desc().nullslast(),
        IncidentReport.created_at.desc()
    ).all()

    results = []
    for c in cases:
        rep = c.report
        triage = rep.ai_triage if rep else None
        counselor_name = f"{c.assigned_counselor.first_name} {c.assigned_counselor.last_name}" if c.assigned_counselor else "Unassigned"
        
        results.append({
            "case_id": c.case_id,
            "report_id": rep.report_id,
            "anonymous_token": rep.anonymous_token,
            "title": rep.title,
            "description": rep.description[:120] + ("..." if len(rep.description) > 120 else ""),
            "bullying_type": rep.bullying_type,
            "location": rep.location,
            "frequency": rep.frequency,
            "educational_level": rep.educational_level,
            "case_status": c.case_status,
            "report_status": rep.status,
            "created_at": rep.created_at,
            "opened_at": c.opened_at,
            "resolved_at": c.resolved_at,
            "assigned_counselor_id": c.assigned_counselor_id,
            "assigned_counselor_name": counselor_name,
            "severity_level": triage.severity_level if triage else "Moderate",
            "threat_score": triage.threat_score if triage else 50,
            "credibility_score": triage.credibility_score if (triage and triage.credibility_score is not None) else 85,
            "authenticity_assessment": triage.authenticity_assessment if (triage and triage.authenticity_assessment) else "High Reliability",
            "categorization": triage.categorization if triage else "RA 10627 Tag",
            "routed_department": triage.routed_department if triage else rep.educational_level,
            "has_evidence": len(rep.evidences) > 0,
            "evidence_count": len(rep.evidences)
        })

    return results

@router.get("/{case_id}", response_model=CaseDetailOut)
def get_case_details(
    case_id: int,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.case_id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case file not found")

    rep = case.report
    triage = rep.ai_triage
    evidences = rep.evidences
    school = rep.school
    counselor_name = f"{case.assigned_counselor.first_name} {case.assigned_counselor.last_name}" if case.assigned_counselor else None

    # Get active mediation and agreement details
    active_mediation = db.query(MediationSession).filter(MediationSession.case_id == case.case_id).order_by(MediationSession.created_at.desc()).first()
    active_agreement = db.query(BehavioralAgreement).filter(BehavioralAgreement.case_id == case.case_id).order_by(BehavioralAgreement.created_at.desc()).first()
    messages = db.query(CaseMessage).filter(CaseMessage.report_id == rep.report_id).order_by(CaseMessage.created_at.asc()).all()

    med_dict = None
    if active_mediation:
        med_dict = {
            "mediation_id": active_mediation.mediation_id,
            "pre_conference_done": active_mediation.pre_conference_done,
            "victim_readiness": active_mediation.victim_readiness,
            "offender_accountability": active_mediation.offender_accountability,
            "power_imbalance_safe": active_mediation.power_imbalance_safe,
            "voluntary_consent": active_mediation.voluntary_consent,
            "pre_conference_notes": active_mediation.pre_conference_notes,
            "conference_schedule": active_mediation.conference_schedule,
            "session_outcome": active_mediation.session_outcome,
            "facilitator_notes": active_mediation.facilitator_notes,
            "agreement_terms": active_mediation.agreement_terms,
            "follow_up_date": active_mediation.follow_up_date,
            "status": active_mediation.status
        }

    agr_dict = None
    if active_agreement:
        agr_dict = {
            "agreement_id": active_agreement.agreement_id,
            "title": active_agreement.title,
            "offender_commitments": active_agreement.offender_commitments,
            "repair_actions": active_agreement.repair_actions,
            "monitoring_frequency": active_agreement.monitoring_frequency,
            "target_completion_date": active_agreement.target_completion_date,
            "compliance_status": active_agreement.compliance_status,
            "last_check_in": active_agreement.last_check_in,
            "check_in_notes": active_agreement.check_in_notes
        }

    # Audit log
    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="VIEW_CASE",
        module="CASE_MANAGEMENT",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Viewed case #{case_id} (Token: {rep.anonymous_token})"
    )

    return {
        "case_id": case.case_id,
        "report_id": rep.report_id,
        "anonymous_token": rep.anonymous_token,
        "school_id": school.school_id if school else 1,
        "school_name": school.name if school else "General Campus",
        "title": rep.title,
        "description": rep.description,
        "bullying_type": rep.bullying_type,
        "location": rep.location,
        "frequency": rep.frequency,
        "date_of_incident": rep.date_of_incident,
        "educational_level": rep.educational_level,
        "report_status": rep.status,
        "case_status": case.case_status,
        "case_notes": case.case_notes,
        "closure_summary": case.closure_summary,
        "assigned_counselor_id": case.assigned_counselor_id,
        "assigned_counselor_name": counselor_name,
        "opened_at": case.opened_at,
        "resolved_at": case.resolved_at,
        "triage": triage,
        "evidences": evidences,
        "mediation": med_dict,
        "agreement": agr_dict,
        "messages": messages,
        "ai_chat_active": rep.ai_chat_active if rep.ai_chat_active is not None else True,
        # Whistleblower voluntary disclosure
        "is_identity_revealed": rep.is_identity_revealed if rep.is_identity_revealed is not None else False,
        "revealed_name": rep.revealed_name,
        "revealed_grade_section": rep.revealed_grade_section,
        "revealed_contact": rep.revealed_contact,
        "preferred_contact_method": rep.preferred_contact_method,
        "revealed_notes": rep.revealed_notes,
        "revealed_at": rep.revealed_at,
        # Staff Commitment & Custody Pledge
        "staff_committed_at": case.staff_committed_at,
        "staff_commitment_notes": case.staff_commitment_notes,
        "primary_lead_desk": case.primary_lead_desk or "GUIDANCE_COUNSELOR",
        # Civil Security Unit (CSU) Physical Escort
        "csu_dispatched": case.csu_dispatched if case.csu_dispatched is not None else False,
        "csu_dispatch_notes": case.csu_dispatch_notes,
        "csu_dispatched_at": case.csu_dispatched_at
    }

@router.put("/{case_id}/status")
def update_case_status(
    case_id: int,
    status_update: CaseUpdateStatus,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.case_id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case file not found")

    old_status = case.case_status
    case.case_status = status_update.case_status
    case.report.status = status_update.case_status

    if status_update.case_notes:
        case.case_notes = (case.case_notes or "") + f"\n[{datetime.now().strftime('%Y-%m-%d %H:%M')}] {status_update.case_notes}"
    if status_update.closure_summary:
        case.closure_summary = status_update.closure_summary

    if status_update.case_status in ["RESOLVED", "CLOSED", "DISMISSED", "DISMISSED_UNSUBSTANTIATED"]:
        case.resolved_at = datetime.now(timezone.utc)

    db.commit()

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="UPDATE_STATUS",
        module="CASE_MANAGEMENT",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Changed Case #{case_id} status from {old_status} to {status_update.case_status}"
    )

    return {"message": "Case status updated successfully", "case_status": case.case_status}

@router.post("/{case_id}/restore-quarantine")
def restore_quarantined_case(
    case_id: int,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Restores an auto-quarantined report back to the active counselor docket.
    """
    case = db.query(Case).filter(Case.case_id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case file not found.")

    old_status = case.case_status
    case.case_status = "ACTIVE"
    timestamp_str = datetime.now().strftime("%Y-%m-%d %H:%M")
    case.case_notes = (case.case_notes or "") + f"\n\n[{timestamp_str}] Restored from AI Spam Quarantine by Counselor {current_user.first_name} {current_user.last_name}."
    db.commit()

    # Audit log
    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="RESTORE_QUARANTINE",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Restored Case #{case_id} from {old_status} back to ACTIVE docket."
    )

    return {"message": "Case restored to active docket successfully.", "case_id": case_id, "case_status": "ACTIVE"}

@router.post("/{case_id}/dismiss")
def dismiss_case(
    case_id: int,
    dismiss_req: CaseDismissRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.case_id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case file not found")

    old_status = case.case_status
    case.case_status = "DISMISSED"
    case.report.status = "DISMISSED"
    case.resolved_at = datetime.now(timezone.utc)

    timestamp_str = datetime.now().strftime("%Y-%m-%d %H:%M")
    reason_text = dismiss_req.dismissal_reason or "Unsubstantiated / False Report"
    notes_detail = f": {dismiss_req.dismissal_notes}" if dismiss_req.dismissal_notes else ""
    dismiss_entry = f"[{timestamp_str}] CASE DISMISSED as '{reason_text}' by Counselor {current_user.first_name} {current_user.last_name}{notes_detail}."
    
    case.case_notes = (case.case_notes or "") + f"\n\n{dismiss_entry}"
    case.closure_summary = f"DISMISSED ({reason_text}){notes_detail}"

    db.commit()

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="DISMISS_CASE",
        module="CASE_MANAGEMENT",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Dismissed Case #{case_id} from {old_status} to DISMISSED ({reason_text})"
    )

    return {
        "message": "Case successfully dismissed as unsubstantiated/false report",
        "case_id": case.case_id,
        "case_status": "DISMISSED",
        "closure_summary": case.closure_summary
    }

@router.put("/{case_id}/assign")
def assign_counselor_to_case(
    case_id: int,
    assign_req: AssignCounselorRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.case_id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case file not found")

    counselor = db.query(User).filter(User.user_id == assign_req.counselor_id).first()
    if not counselor:
        raise HTTPException(status_code=404, detail="Counselor not found")

    case.assigned_counselor_id = counselor.user_id
    if case.case_status == "PENDING":
        case.case_status = "ACTIVE"
        case.report.status = "ASSIGNED"

    db.commit()

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="ASSIGN_COUNSELOR",
        module="CASE_MANAGEMENT",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Assigned Case #{case_id} to {counselor.first_name} {counselor.last_name}"
    )

    return {"message": f"Case #{case_id} successfully assigned to {counselor.first_name} {counselor.last_name}"}

@router.post("/{case_id}/messages", response_model=CaseMessageOut)
def send_counselor_message(
    case_id: int,
    msg_in: CaseMessageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.case_id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case file not found")

    sender_title = f"{current_user.first_name} {current_user.last_name} ({current_user.role})"
    msg = CaseMessage(
        report_id=case.report_id,
        sender_type="COUNSELOR",
        sender_name=sender_title,
        message_text=msg_in.message_text
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg

@router.post("/{case_id}/toggle-ai-chat")
def toggle_ai_chat_control(
    case_id: int,
    request: Request,
    target_active: Optional[bool] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Module 1.3 & 2.4: Counselor Take-Over / Handover Control.
    Allows guidance counselors or school officials to take over the conversation
    from the AI Companion, or yield control back to the AI.
    """
    case = db.query(Case).filter(Case.case_id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case file not found")

    report = case.report
    current_state = report.ai_chat_active if report.ai_chat_active is not None else True

    if target_active is not None:
        new_state = target_active
    else:
        new_state = not current_state

    report.ai_chat_active = new_state

    counselor_name = f"{current_user.first_name} {current_user.last_name}"
    if not new_state:
        # Counselor takes over
        notice_text = f"🛡️ Guidance Counselor {counselor_name} has taken over the chat to speak with you directly."
        log_action = "COUNSELOR_TAKE_OVER_CHAT"
    else:
        # Resumed to AI Companion
        notice_text = f"🤖 BraveSpace AI Companion has resumed active support for this chat session."
        log_action = "RESUME_AI_COMPANION_CHAT"

    # Insert system event notice into message feed
    notice_msg = CaseMessage(
        report_id=report.report_id,
        sender_type="SYSTEM",
        sender_name="System Notice",
        message_text=notice_text
    )
    db.add(notice_msg)
    db.commit()

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action=log_action,
        module="CASE_MANAGEMENT",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Case #{case_id}: Changed AI chat active state to {new_state}"
    )

    return {
        "case_id": case_id,
        "ai_chat_active": new_state,
        "message": f"Chat mode switched successfully. AI active: {new_state}",
        "notice": notice_text
    }

@router.post("/{case_id}/commit")
def commit_to_case(
    case_id: int,
    commit_req: StaffCommitmentRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Staff Case Commitment & Custody Pledge:
    A licensed guidance counselor or officer formally assumes custody
    and commits to the safety and restorative management of the whistleblower's case.
    """
    case = db.query(Case).filter(Case.case_id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case file not found")

    case.assigned_counselor_id = current_user.user_id
    case.staff_committed_at = datetime.now(timezone.utc)
    case.staff_commitment_notes = commit_req.staff_commitment_notes.strip()
    case.primary_lead_desk = commit_req.primary_lead_desk
    if case.case_status == "PENDING":
        case.case_status = "ACTIVE"
        case.report.status = "ACTIVE"

    counselor_name = f"{current_user.first_name} {current_user.last_name}"
    desk_label = "Child Protection Committee (CPC) Guidance Office" if commit_req.primary_lead_desk == "GUIDANCE_COUNSELOR" else "Civil Security Unit (CSU) Safety Desk"

    if commit_req.notify_student:
        commitment_msg = CaseMessage(
            report_id=case.report.report_id,
            sender_type="COUNSELOR",
            sender_name=f"{counselor_name} (Lead Counselor)",
            message_text=f"Formal Staff Commitment: I have officially assumed protective custody of your case under {desk_label} protocols. Safety SLA target: {commit_req.initial_sla}. Pledge: {commit_req.staff_commitment_notes}"
        )
        db.add(commitment_msg)

    # Append to case notes
    existing_notes = case.case_notes or ""
    case.case_notes = existing_notes + f"\n[{datetime.now().strftime('%Y-%m-%d %H:%M')}] [STAFF COMMITMENT]: Counselor {counselor_name} formally committed to case. Desk: {commit_req.primary_lead_desk}. SLA: {commit_req.initial_sla}."

    db.commit()

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="STAFF_COMMIT_CASE",
        module="CASE_MANAGEMENT",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Counselor {counselor_name} pledged formal commitment to Case #{case_id} (Lead Desk: {commit_req.primary_lead_desk})"
    )

    return {
        "message": f"Successfully assumed formal custody of Case #{case_id}.",
        "case_id": case_id,
        "assigned_counselor_id": case.assigned_counselor_id,
        "assigned_counselor_name": counselor_name,
        "staff_committed_at": case.staff_committed_at,
        "primary_lead_desk": case.primary_lead_desk
    }

@router.post("/{case_id}/dispatch-csu")
def dispatch_csu_security_patrol(
    case_id: int,
    csu_req: CSUDispatchRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Civil Security Unit (CSU) Physical Escort & Hotspot Patrol:
    Dispatches campus marshals to physical hotspots (e.g. gates, 3rd floor science corridor)
    for imminent physical bullying, violence, or stalking risks.
    """
    case = db.query(Case).filter(Case.case_id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case file not found")

    case.csu_dispatched = csu_req.csu_dispatched
    case.csu_dispatch_notes = csu_req.csu_dispatch_notes.strip()
    case.csu_dispatched_at = datetime.now(timezone.utc) if csu_req.csu_dispatched else None

    status_str = "DEPLOYED" if csu_req.csu_dispatched else "STAND_DOWN"
    notice_text = f"🚨 Campus Safety Alert: Civil Security Unit (CSU) campus marshals have been dispatched to patrol: {csu_req.campus_hotspots or 'Campus Corridor & Perimeter Gates'} for your physical protection."

    if csu_req.csu_dispatched:
        csu_msg = CaseMessage(
            report_id=case.report.report_id,
            sender_type="SYSTEM",
            sender_name="Civil Security Unit",
            message_text=notice_text
        )
        db.add(csu_msg)

    # Append to case notes
    existing_notes = case.case_notes or ""
    case.case_notes = existing_notes + f"\n[{datetime.now().strftime('%Y-%m-%d %H:%M')}] [CSU SECURITY PATROL]: {status_str} by {current_user.first_name} {current_user.last_name}. Hotspots: {csu_req.campus_hotspots}. Notes: {csu_req.csu_dispatch_notes}"

    db.commit()

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="DISPATCH_CSU_PATROL",
        module="CASE_MANAGEMENT",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Case #{case_id}: CSU Security Patrol updated to {status_str} ({csu_req.campus_hotspots})"
    )

    return {
        "message": f"Civil Security Unit patrol status updated to {status_str}.",
        "case_id": case_id,
        "csu_dispatched": case.csu_dispatched,
        "csu_dispatch_notes": case.csu_dispatch_notes,
        "csu_dispatched_at": case.csu_dispatched_at
    }
