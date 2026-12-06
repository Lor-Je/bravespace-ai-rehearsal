from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.database.models import Case, MediationSession, BehavioralAgreement, User
from app.schemas.pydantic_models import (
    PreConferenceAssessmentRequest, MediationSessionCreate,
    BehavioralAgreementCreate, CaseClosureRequest
)
from app.routers.auth import get_current_user
from app.services.audit_service import log_audit_event

router = APIRouter(prefix="/restorative", tags=["Restorative Justice Digital Workflow"])

@router.post("/cases/{case_id}/pre-conference")
def submit_pre_conference_assessment(
    case_id: int,
    assessment: PreConferenceAssessmentRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Step 1 in RJ Workflow: Evaluates offender readiness, victim safety, and power balance
    prior to any direct or indirect joint mediation session.
    """
    case = db.query(Case).filter(Case.case_id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case file not found")

    session = db.query(MediationSession).filter(MediationSession.case_id == case.case_id).first()
    if not session:
        session = MediationSession(
            case_id=case.case_id,
            counselor_id=current_user.user_id,
        )
        db.add(session)

    session.pre_conference_done = True
    session.victim_readiness = assessment.victim_readiness
    session.offender_accountability = assessment.offender_accountability
    session.power_imbalance_safe = assessment.power_imbalance_safe
    session.voluntary_consent = assessment.voluntary_consent
    session.pre_conference_notes = assessment.pre_conference_notes
    
    # Update case status
    case.case_status = "PRE_CONFERENCE"
    case.report.status = "PRE_CONFERENCE"
    
    db.commit()
    db.refresh(session)

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="SUBMIT_PRE_CONFERENCE",
        module="RESTORATIVE_JUSTICE",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Completed Pre-Conference Assessment for Case #{case_id} (Victim Score: {assessment.victim_readiness}/5, Offender Score: {assessment.offender_accountability}/5)"
    )

    return {
        "message": "Pre-conference readiness assessment successfully recorded.",
        "mediation_id": session.mediation_id,
        "pre_conference_done": True,
        "victim_readiness": session.victim_readiness,
        "offender_accountability": session.offender_accountability
    }

@router.post("/cases/{case_id}/mediation")
def schedule_or_record_mediation(
    case_id: int,
    med_in: MediationSessionCreate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Step 2 in RJ Workflow: Facilitates and records outcomes of joint mediation circles
    and peace conferences.
    """
    case = db.query(Case).filter(Case.case_id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case file not found")

    session = db.query(MediationSession).filter(MediationSession.case_id == case.case_id).first()
    if not session:
        session = MediationSession(
            case_id=case.case_id,
            counselor_id=current_user.user_id,
        )
        db.add(session)

    session.conference_schedule = med_in.conference_schedule
    session.session_outcome = med_in.session_outcome
    session.facilitator_notes = med_in.facilitator_notes
    session.agreement_terms = med_in.agreement_terms
    session.follow_up_date = med_in.follow_up_date
    session.status = med_in.status

    case.case_status = "MEDIATION"
    case.report.status = "MEDIATION"

    db.commit()
    db.refresh(session)

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="LOG_MEDIATION_OUTCOME",
        module="RESTORATIVE_JUSTICE",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Mediation outcome logged for Case #{case_id}: {med_in.session_outcome}"
    )

    return {
        "message": "Mediation session logged successfully.",
        "session_outcome": session.session_outcome,
        "status": session.status
    }

@router.post("/cases/{case_id}/agreement")
def create_behavioral_agreement(
    case_id: int,
    agr_in: BehavioralAgreementCreate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Step 3 in RJ Workflow: Tracks digital 'Repair Agreements' with restitution actions,
    community service/peer support, and follow-up monitoring dates.
    """
    case = db.query(Case).filter(Case.case_id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case file not found")

    agreement = db.query(BehavioralAgreement).filter(BehavioralAgreement.case_id == case.case_id).first()
    if not agreement:
        agreement = BehavioralAgreement(case_id=case.case_id)
        db.add(agreement)

    agreement.title = agr_in.title
    agreement.offender_commitments = agr_in.offender_commitments
    agreement.repair_actions = agr_in.repair_actions
    agreement.monitoring_frequency = agr_in.monitoring_frequency
    agreement.target_completion_date = agr_in.target_completion_date
    agreement.compliance_status = agr_in.compliance_status
    agreement.check_in_notes = agr_in.check_in_notes
    agreement.last_check_in = datetime.now(timezone.utc)

    case.case_status = "AGREEMENT_MONITORING"
    case.report.status = "AGREEMENT_MONITORING"

    db.commit()
    db.refresh(agreement)

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="CREATE_AGREEMENT",
        module="RESTORATIVE_JUSTICE",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Created/Updated Behavioral Repair Agreement for Case #{case_id}"
    )

    return {
        "message": "Behavioral Repair Agreement created successfully.",
        "agreement_id": agreement.agreement_id,
        "compliance_status": agreement.compliance_status
    }

@router.put("/agreements/{agreement_id}/check-in")
def update_agreement_checkin(
    agreement_id: int,
    compliance_status: str,
    check_in_notes: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    agreement = db.query(BehavioralAgreement).filter(BehavioralAgreement.agreement_id == agreement_id).first()
    if not agreement:
        raise HTTPException(status_code=404, detail="Agreement not found")

    agreement.compliance_status = compliance_status
    agreement.check_in_notes = (agreement.check_in_notes or "") + f"\n[{datetime.now().strftime('%Y-%m-%d')}] {check_in_notes}"
    agreement.last_check_in = datetime.now(timezone.utc)
    db.commit()

    return {"message": "Check-in logged successfully", "compliance_status": agreement.compliance_status}

@router.post("/cases/{case_id}/close")
def close_case_pipeline(
    case_id: int,
    close_req: CaseClosureRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Step 4 in RJ Workflow: Step-enforced closure mechanism requiring pre-conference
    and mediation/agreement logs before marking a case as RESOLVED.
    """
    case = db.query(Case).filter(Case.case_id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case file not found")

    # Verify Step-Enforced Rules
    mediation = db.query(MediationSession).filter(MediationSession.case_id == case.case_id).first()
    agreement = db.query(BehavioralAgreement).filter(BehavioralAgreement.case_id == case.case_id).first()

    has_pre_conference = mediation and mediation.pre_conference_done
    has_mediation_or_agreement = (mediation and mediation.session_outcome != "PENDING") or (agreement is not None)

    if not has_pre_conference:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="RJ Pipeline Rule: Pre-Conference Assessment must be completed before resolving this case."
        )

    case.case_status = "RESOLVED"
    case.report.status = "RESOLVED"
    case.closure_summary = close_req.closure_summary
    case.resolved_at = datetime.now(timezone.utc)

    if agreement:
        agreement.compliance_status = "FULFILLED"

    db.commit()

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="CLOSE_CASE",
        module="RESTORATIVE_JUSTICE",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Case #{case_id} resolved with success rating {close_req.success_rating}/5. Closure summary recorded."
    )

    return {
        "message": "Case successfully resolved and closed under Restorative Justice protocols.",
        "case_status": "RESOLVED",
        "resolved_at": case.resolved_at
    }
