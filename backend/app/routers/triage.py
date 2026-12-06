from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.database.models import IncidentReport, AITriage, User
from app.services.ai_triage import analyze_incident_report
from app.routers.auth import get_current_user
from app.services.audit_service import log_audit_event

router = APIRouter(prefix="/triage", tags=["Multimodal AI Triage"])

@router.post("/re-analyze/{report_id}")
def rerun_triage_analysis(
    report_id: int,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Reruns the Multimodal AI Triage Engine on an existing report.
    Useful when additional evidence or narrative edits have been supplied.
    """
    report = db.query(IncidentReport).filter(IncidentReport.report_id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Incident report not found")

    has_image = len(report.evidences) > 0
    image_paths = [str(ev.file_path) for ev in report.evidences if ev.file_path]
    triage_result = analyze_incident_report(
        description=report.description,
        bullying_type=report.bullying_type,
        location=report.location,
        frequency=report.frequency,
        educational_level=report.educational_level,
        has_image_evidence=has_image,
        image_paths=image_paths
    )

    triage = report.ai_triage
    if not triage:
        triage = AITriage(report_id=report.report_id)
        db.add(triage)

    triage.severity_level = triage_result["severity_level"]
    triage.threat_score = triage_result["threat_score"]
    triage.credibility_score = triage_result.get("credibility_score", 85)
    triage.authenticity_assessment = triage_result.get("authenticity_assessment", "High Reliability")
    triage.image_authenticity = triage_result.get("image_authenticity", "AUTHENTIC_CAPTURE")
    triage.web_forensics_notes = triage_result.get("web_forensics_notes")
    triage.sentiment_score = triage_result["sentiment_score"]
    triage.text_analysis = triage_result["text_analysis"]
    triage.image_analysis = triage_result["image_analysis"]
    triage.categorization = triage_result["categorization"]
    triage.confidence_score = triage_result["confidence_score"]
    triage.routed_department = triage_result["routed_department"]
    triage.reasoning = triage_result["reasoning"]
    triage.recommended_actions = triage_result["recommended_actions"]

    db.commit()
    db.refresh(triage)

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="RERUN_AI_TRIAGE",
        module="AI_TRIAGE",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Re-analyzed Report #{report_id}. New threat score: {triage.threat_score}/100, credibility: {triage.credibility_score}/100"
    )

    return {
        "message": "AI triage analysis refreshed successfully.",
        "severity_level": triage.severity_level,
        "threat_score": triage.threat_score,
        "credibility_score": triage.credibility_score,
        "authenticity_assessment": triage.authenticity_assessment,
        "image_authenticity": triage.image_authenticity,
        "categorization": triage.categorization,
        "confidence_score": triage.confidence_score,
        "reasoning": triage.reasoning
    }
