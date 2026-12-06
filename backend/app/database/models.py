from datetime import datetime, timezone
from sqlalchemy import (
    Column, Integer, String, Text, Boolean, DateTime, Float, ForeignKey, Enum as SQLEnum
)
from sqlalchemy.orm import relationship
from app.database.connection import Base

def utc_now():
    return datetime.now(timezone.utc)

class School(Base):
    __tablename__ = "schools"

    school_id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    code = Column(String(50), unique=True, index=True, nullable=False)
    address = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=utc_now)

    users = relationship("User", back_populates="school", cascade="all, delete-orphan")
    reports = relationship("IncidentReport", back_populates="school", cascade="all, delete-orphan")
    compliance_reports = relationship("ComplianceReport", back_populates="school", cascade="all, delete-orphan")


class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.school_id"), nullable=True)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default="Counselor")  # "Admin", "Counselor", "Student"
    department = Column(String(100), nullable=False, default="K12_BasicEd")  # "K12_BasicEd", "College_OSA", "System_Admin"
    student_id_number = Column(String(50), unique=True, index=True, nullable=True)  # e.g., 23804800
    age = Column(Integer, nullable=True)  # e.g., 20
    grade_section = Column(String(120), nullable=True)  # e.g., BSIT 3rd Year - Sec A / Grade 11 STEM
    campus_code = Column(String(50), nullable=True)  # e.g., UC-MAIN
    must_set_password = Column(Boolean, default=False)  # True for newly imported/added LMS students before first login
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utc_now)

    school = relationship("School", back_populates="users")
    assigned_cases = relationship("Case", back_populates="assigned_counselor")
    mediation_sessions = relationship("MediationSession", back_populates="counselor")
    audit_logs = relationship("AuditLog", back_populates="user")


class IncidentReport(Base):
    __tablename__ = "incident_reports"

    report_id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.school_id"), nullable=False)
    student_user_id = Column(Integer, ForeignKey("users.user_id"), nullable=True, index=True)  # Verified UC Main student for weekly rate limit
    anonymous_token = Column(String(50), unique=True, index=True, nullable=False)  # e.g., BSA-2026-X8K92
    title = Column(String(255), nullable=True)
    description = Column(Text, nullable=False)
    bullying_type = Column(String(100), nullable=False)  # Verbal, Physical, Cyber, Social, Sexual, Other
    location = Column(String(150), nullable=False)  # Hallway, Cafeteria, Classroom, Restroom, Online, Transport
    frequency = Column(String(50), nullable=False, default="Once")  # Once, Few, Ongoing
    date_of_incident = Column(String(50), nullable=True)
    educational_level = Column(String(50), default="K12_BasicEd")  # K12_BasicEd, College_OSA
    status = Column(String(50), default="PENDING", index=True)  # PENDING, TRIAGED, ASSIGNED, PRE_CONFERENCE, MEDIATION, AGREEMENT_MONITORING, RESOLVED, CLOSED
    ai_chat_active = Column(Boolean, default=True)  # True = AI Companion chats with student; False = Human counselor took over

    # Voluntary Whistleblower Identity Disclosure
    is_identity_revealed = Column(Boolean, default=False)
    revealed_name = Column(String(200), nullable=True)
    revealed_grade_section = Column(String(100), nullable=True)
    revealed_contact = Column(String(100), nullable=True)
    preferred_contact_method = Column(String(100), nullable=True)  # DISCREET_CALL_SLIP, PRIVATE_SIDE_ROOM, DIRECT_COUNSELOR
    revealed_notes = Column(Text, nullable=True)
    revealed_at = Column(DateTime, nullable=True)

    created_at = Column(DateTime, default=utc_now)

    school = relationship("School", back_populates="reports")
    ai_triage = relationship("AITriage", back_populates="report", uselist=False, cascade="all, delete-orphan")
    evidences = relationship("Evidence", back_populates="report", cascade="all, delete-orphan")
    case_file = relationship("Case", back_populates="report", uselist=False, cascade="all, delete-orphan")
    messages = relationship("CaseMessage", back_populates="report", cascade="all, delete-orphan")


class AITriage(Base):
    __tablename__ = "ai_triage"

    analysis_id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("incident_reports.report_id"), unique=True, nullable=False)
    severity_level = Column(String(50), nullable=False, default="Moderate")  # Low, Moderate, High, Critical
    threat_score = Column(Integer, default=50)  # 0-100
    credibility_score = Column(Integer, default=85)  # 0-100 authenticity & credibility index
    authenticity_assessment = Column(String(100), default="High Reliability")  # High Reliability, Plausible, Needs Verification, Suspected False
    image_authenticity = Column(String(50), default="AUTHENTIC_CAPTURE")  # AUTHENTIC_CAPTURE, SUSPECTED_INTERNET_STOCK, FAKED_CHAT_GENERATOR, NO_EVIDENCE_ATTACHED
    web_forensics_notes = Column(Text, nullable=True)
    sentiment_score = Column(Float, default=0.0)  # -1.0 to 1.0
    text_analysis = Column(Text, nullable=True)
    image_analysis = Column(Text, nullable=True)
    categorization = Column(String(150), nullable=False)  # RA 10627 Category (Physical, Verbal, Social, Cyber, Sexual)
    confidence_score = Column(Float, default=0.92)  # 0.0 - 1.0
    routed_department = Column(String(100), nullable=False, default="K12_BasicEd")  # K12_BasicEd, College_OSA
    reasoning = Column(Text, nullable=True)
    recommended_actions = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=utc_now)

    report = relationship("IncidentReport", back_populates="ai_triage")


class Evidence(Base):
    __tablename__ = "evidences"

    evidence_id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("incident_reports.report_id"), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_type = Column(String(50), nullable=False)  # image/jpeg, image/png, image/webp
    file_size_kb = Column(Integer, default=0)
    exif_stripped = Column(Boolean, default=True)
    metadata_summary = Column(Text, nullable=True)  # sanitized details (GPS stripped, camera ID removed)
    uploaded_at = Column(DateTime, default=utc_now)

    report = relationship("IncidentReport", back_populates="evidences")


class Case(Base):
    __tablename__ = "cases"

    case_id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("incident_reports.report_id"), unique=True, nullable=False)
    assigned_counselor_id = Column(Integer, ForeignKey("users.user_id"), nullable=True)
    case_status = Column(String(50), default="ACTIVE", index=True)  # ACTIVE, PRE_CONFERENCE, MEDIATION, AGREEMENT_MONITORING, RESOLVED, CLOSED
    case_notes = Column(Text, nullable=True)
    closure_summary = Column(Text, nullable=True)

    # Staff Commitment & Intake Pledge
    staff_committed_at = Column(DateTime, nullable=True)
    staff_commitment_notes = Column(Text, nullable=True)
    primary_lead_desk = Column(String(50), default="GUIDANCE_COUNSELOR")  # GUIDANCE_COUNSELOR, CIVIL_SECURITY_UNIT, JOINT_TASKFORCE

    # Civil Security Unit (CSU) Physical Escort & Hotspot Patrol
    csu_dispatched = Column(Boolean, default=False)
    csu_dispatch_notes = Column(Text, nullable=True)
    csu_dispatched_at = Column(DateTime, nullable=True)

    opened_at = Column(DateTime, default=utc_now)
    resolved_at = Column(DateTime, nullable=True)

    report = relationship("IncidentReport", back_populates="case_file")
    assigned_counselor = relationship("User", back_populates="assigned_cases")
    mediation_sessions = relationship("MediationSession", back_populates="case_parent", cascade="all, delete-orphan")
    behavioral_agreements = relationship("BehavioralAgreement", back_populates="case_parent", cascade="all, delete-orphan")


class MediationSession(Base):
    __tablename__ = "mediation_sessions"

    mediation_id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.case_id"), nullable=False)
    counselor_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    
    # Pre-Conference Assessment
    pre_conference_done = Column(Boolean, default=False)
    victim_readiness = Column(Integer, default=3)  # 1 to 5
    offender_accountability = Column(Integer, default=3)  # 1 to 5
    power_imbalance_safe = Column(Boolean, default=True)
    voluntary_consent = Column(Boolean, default=True)
    pre_conference_notes = Column(Text, nullable=True)
    
    # Joint Mediation Session
    conference_schedule = Column(DateTime, nullable=True)
    session_outcome = Column(String(100), default="PENDING")  # PENDING, CONSENSUS_REACHED, PARTIAL_AGREEMENT, REFERRED_TO_DISCIPLINARY
    facilitator_notes = Column(Text, nullable=True)
    agreement_terms = Column(Text, nullable=True)
    follow_up_date = Column(DateTime, nullable=True)
    status = Column(String(50), default="SCHEDULED")  # SCHEDULED, COMPLETED, POSTPONED, CANCELLED
    created_at = Column(DateTime, default=utc_now)

    case_parent = relationship("Case", back_populates="mediation_sessions")
    counselor = relationship("User", back_populates="mediation_sessions")


class BehavioralAgreement(Base):
    __tablename__ = "behavioral_agreements"

    agreement_id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.case_id"), nullable=False)
    title = Column(String(255), default="Restorative Repair & Behavioral Agreement")
    offender_commitments = Column(Text, nullable=False)  # e.g., Formal written apology, anger management sessions
    repair_actions = Column(Text, nullable=False)  # e.g., Community service, positive peer mentoring
    monitoring_frequency = Column(String(50), default="Bi-weekly")  # Weekly, Bi-weekly, Monthly
    target_completion_date = Column(DateTime, nullable=True)
    compliance_status = Column(String(50), default="IN_PROGRESS")  # IN_PROGRESS, FULFILLED, BREACHED
    last_check_in = Column(DateTime, default=utc_now)
    check_in_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utc_now)

    case_parent = relationship("Case", back_populates="behavioral_agreements")


class ComplianceReport(Base):
    __tablename__ = "compliance_reports"

    compliance_id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.school_id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    report_type = Column(String(50), nullable=False)  # DEPED_RA10627, COLLEGE_OSA
    report_period = Column(String(100), nullable=False)  # e.g., "SY 2025-2026 Quarter 1"
    total_cases = Column(Integer, default=0)
    deped_aligned = Column(Boolean, default=True)
    file_path = Column(String(500), nullable=True)
    generated_at = Column(DateTime, default=utc_now)

    school = relationship("School", back_populates="compliance_reports")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    log_id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id"), nullable=True)
    user_email = Column(String(255), nullable=True)
    action = Column(String(100), nullable=False)  # "VIEW_CASE", "UPDATE_STATUS", "SUBMIT_PRE_CONFERENCE", "CREATE_AGREEMENT", "EXPORT_DEPED_PDF", "LOGIN"
    module = Column(String(100), nullable=False)  # "CASE_MANAGEMENT", "RESTORATIVE_JUSTICE", "COMPLIANCE", "AUTH", "STAFF"
    ip_address = Column(String(50), default="127.0.0.1")
    details = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=utc_now)

    user = relationship("User", back_populates="audit_logs")


class CaseMessage(Base):
    __tablename__ = "case_messages"

    message_id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("incident_reports.report_id"), nullable=False)
    sender_type = Column(String(50), nullable=False)  # "STUDENT", "COUNSELOR"
    sender_name = Column(String(100), default="Anonymous Student")
    message_text = Column(Text, nullable=False)
    created_at = Column(DateTime, default=utc_now)

    report = relationship("IncidentReport", back_populates="messages")
