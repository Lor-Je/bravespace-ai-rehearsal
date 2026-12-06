import os
from pathlib import Path
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from PIL import Image, ImageDraw, ImageFont
from app.database.connection import SessionLocal, Base, engine
from app.database.models import (
    School, User, IncidentReport, AITriage, Evidence, Case,
    MediationSession, BehavioralAgreement, AuditLog, CaseMessage, ComplianceReport
)
from app.core.security import get_password_hash
from app.core.config import settings
from app.services.ai_triage import analyze_incident_report
from app.services.pdf_generator import generate_deped_ra10627_pdf

def create_sample_evidence_images():
    upload_dir = settings.UPLOAD_FOLDER
    upload_dir.mkdir(exist_ok=True)
    
    img1_path = upload_dir / "evidence_seed_1.webp"
    if not img1_path.exists():
        img1 = Image.new("RGB", (700, 450), color=(28, 37, 65))
        draw1 = ImageDraw.Draw(img1)
        draw1.rectangle([(20, 20), (680, 430)], outline=(72, 202, 228), width=3)
        draw1.text((40, 40), "[SIMULATED CHAT EVIDENCE - SANITIZED]", fill=(6, 214, 160))
        draw1.text((40, 80), "Student A: 'Stay away from the 3rd floor hallway if you know what is good for you.'", fill=(255, 255, 255))
        draw1.text((40, 120), "Student B: 'Nobody wants you in our science project group.'", fill=(255, 255, 255))
        draw1.text((40, 180), "--- METADATA STRIPPED: GPS REMOVED | CAMERA ID PURGED ---", fill=(72, 202, 228))
        img1.save(str(img1_path), "WEBP")

    img2_path = upload_dir / "evidence_seed_2.webp"
    if not img2_path.exists():
        img2 = Image.new("RGB", (700, 450), color=(11, 19, 43))
        draw2 = ImageDraw.Draw(img2)
        draw2.rectangle([(20, 20), (680, 430)], outline=(239, 71, 111), width=3)
        draw2.text((40, 40), "[SIMULATED SOCIAL MEDIA POST - DEFAMATORY CONTENT]", fill=(239, 71, 111))
        draw2.text((40, 80), "Anonymous User: 'Check out this altered photo from Grade 10 section A.'", fill=(255, 255, 255))
        draw2.text((40, 120), "Status: Under Active Investigation & Takedown Protocol", fill=(255, 209, 102))
        draw2.text((40, 180), "--- METADATA STRIPPED: 0 EXIF HEADERS RETAINED ---", fill=(72, 202, 228))
        img2.save(str(img2_path), "WEBP")

def ensure_schema_migrations():
    """Ensure SQLite columns exist for new consultation feature additions."""
    from sqlalchemy import text
    try:
        with engine.connect() as conn:
            # Check incident_reports columns
            cursor = conn.execute(text("PRAGMA table_info(incident_reports)"))
            existing_cols = [row[1] for row in cursor.fetchall()]
            if "is_identity_revealed" not in existing_cols:
                conn.execute(text("ALTER TABLE incident_reports ADD COLUMN is_identity_revealed BOOLEAN DEFAULT 0"))
            if "revealed_name" not in existing_cols:
                conn.execute(text("ALTER TABLE incident_reports ADD COLUMN revealed_name VARCHAR(200)"))
            if "revealed_grade_section" not in existing_cols:
                conn.execute(text("ALTER TABLE incident_reports ADD COLUMN revealed_grade_section VARCHAR(100)"))
            if "revealed_contact" not in existing_cols:
                conn.execute(text("ALTER TABLE incident_reports ADD COLUMN revealed_contact VARCHAR(100)"))
            if "preferred_contact_method" not in existing_cols:
                conn.execute(text("ALTER TABLE incident_reports ADD COLUMN preferred_contact_method VARCHAR(100)"))
            if "revealed_notes" not in existing_cols:
                conn.execute(text("ALTER TABLE incident_reports ADD COLUMN revealed_notes TEXT"))
            if "revealed_at" not in existing_cols:
                conn.execute(text("ALTER TABLE incident_reports ADD COLUMN revealed_at DATETIME"))
                
            # Check cases columns
            cursor = conn.execute(text("PRAGMA table_info(cases)"))
            case_cols = [row[1] for row in cursor.fetchall()]
            if "staff_committed_at" not in case_cols:
                conn.execute(text("ALTER TABLE cases ADD COLUMN staff_committed_at DATETIME"))
            if "staff_commitment_notes" not in case_cols:
                conn.execute(text("ALTER TABLE cases ADD COLUMN staff_commitment_notes TEXT"))
            if "primary_lead_desk" not in case_cols:
                conn.execute(text("ALTER TABLE cases ADD COLUMN primary_lead_desk VARCHAR(50) DEFAULT 'GUIDANCE_COUNSELOR'"))
            if "csu_dispatched" not in case_cols:
                conn.execute(text("ALTER TABLE cases ADD COLUMN csu_dispatched BOOLEAN DEFAULT 0"))
            if "csu_dispatch_notes" not in case_cols:
                conn.execute(text("ALTER TABLE cases ADD COLUMN csu_dispatch_notes TEXT"))
            if "csu_dispatched_at" not in case_cols:
                conn.execute(text("ALTER TABLE cases ADD COLUMN csu_dispatched_at DATETIME"))
            conn.commit()
    except Exception as e:
        print(f"Schema migration notice: {e}")

def seed_database(force_reseed=False):
    if force_reseed:
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    ensure_schema_migrations()
    create_sample_evidence_images()
    db: Session = SessionLocal()
    
    # Check if already seeded
    if not force_reseed and db.query(School).filter(School.name.like("%University of Cebu%")).first():
        print("Database already contains University of Cebu seed data.")
        db.close()
        return

    # Clear old non-UC records if any
    db.query(ComplianceReport).delete()
    db.query(AuditLog).delete()
    db.query(CaseMessage).delete()
    db.query(BehavioralAgreement).delete()
    db.query(MediationSession).delete()
    db.query(Case).delete()
    db.query(Evidence).delete()
    db.query(AITriage).delete()
    db.query(IncidentReport).delete()
    db.query(User).delete()
    db.query(School).delete()
    db.commit()

    print("Seeding BraveSpace AI database exclusively with University of Cebu (UC) campuses...")

    # 1. University of Cebu Campuses
    uc_main = School(
        name="University of Cebu - Main Campus",
        code="UC-MAIN",
        address="Sanciangko Street, Cebu City, 6000 Cebu"
    )
    uc_banilad = School(
        name="University of Cebu - Banilad Campus",
        code="UC-BANILAD",
        address="Gov. Cuenco Avenue, Banilad, Cebu City, 6000 Cebu"
    )
    uc_lm = School(
        name="University of Cebu - Lapu-Lapu and Mandaue (LM) Campus",
        code="UC-LM",
        address="A.C. Cortes Avenue, Looc, Mandaue City, 6014 Cebu"
    )
    uc_metc = School(
        name="University of Cebu - METC Campus (Maritime Education & Training Center)",
        code="UC-METC",
        address="Alumnos Street, Mambaling, Cebu City, 6000 Cebu"
    )
    uc_prieto = School(
        name="University of Cebu - Prieto Campus (Senior High & Medical Sciences)",
        code="UC-PRIETO",
        address="Gov. Cuenco Ave., Banilad, Cebu City, 6000 Cebu"
    )
    
    db.add_all([uc_main, uc_banilad, uc_lm, uc_metc, uc_prieto])
    db.commit()
    db.refresh(uc_main)
    db.refresh(uc_banilad)
    db.refresh(uc_lm)
    db.refresh(uc_metc)
    db.refresh(uc_prieto)

    # 2. Staff Accounts for University of Cebu
    admin_user = User(
        school_id=uc_main.school_id,
        first_name="Dr. Alicia",
        last_name="Santos",
        email="admin@bravespace.edu",
        password_hash=get_password_hash("AdminPass123!"),
        role="Admin",
        department="System_Admin",
        is_active=True
    )
    
    k12_counselor = User(
        school_id=uc_main.school_id,
        first_name="Maria Corazon",
        last_name="Dela Cruz, RGC",
        email="counselor.k12@bravespace.edu",
        password_hash=get_password_hash("CounselorPass123!"),
        role="Counselor",
        department="K12_BasicEd",
        is_active=True
    )
    
    osa_counselor = User(
        school_id=uc_banilad.school_id,
        first_name="Prof. Ronald",
        last_name="Mendoza",
        email="counselor.osa@bravespace.edu",
        password_hash=get_password_hash("CounselorPass123!"),
        role="Counselor",
        department="College_OSA",
        is_active=True
    )

    db.add_all([admin_user, k12_counselor, osa_counselor])
    db.commit()
    db.refresh(admin_user)
    db.refresh(k12_counselor)
    db.refresh(osa_counselor)

    # 3. Seed Incidents across University of Cebu Campuses
    now = datetime.now(timezone.utc)

    # Incident 1: UC Main Campus - Grade 9 Ongoing Verbal & Social Exclusion (Active in Restorative Monitoring)
    token1 = "BSA-2026-X8K92"
    desc1 = "A group of Grade 9 students at UC Main repeatedly corners me at the 3rd floor hallway near the science lab and cafeteria during lunch break. They push my tray, call me derogatory names, and make other classmates ignore me in group projects. This has been going on for 3 weeks."
    rep1 = IncidentReport(
        school_id=uc_main.school_id,
        anonymous_token=token1,
        title="Repeated Verbal Harassment in UC Main 3rd Floor Hallway",
        description=desc1,
        bullying_type="Verbal",
        location="Hallway",
        frequency="Ongoing",
        date_of_incident=(now - timedelta(days=5)).strftime("%Y-%m-%d"),
        educational_level="K12_BasicEd",
        status="AGREEMENT_MONITORING",
        created_at=now - timedelta(days=5)
    )
    db.add(rep1)
    db.commit()
    db.refresh(rep1)

    triage1_data = analyze_incident_report(desc1, "Verbal", "Hallway", "Ongoing", "K12_BasicEd", has_image_evidence=True)
    triage1 = AITriage(
        report_id=rep1.report_id,
        severity_level=triage1_data["severity_level"],
        threat_score=triage1_data["threat_score"],
        sentiment_score=triage1_data["sentiment_score"],
        text_analysis=triage1_data["text_analysis"],
        image_analysis=triage1_data["image_analysis"],
        categorization=triage1_data["categorization"],
        confidence_score=triage1_data["confidence_score"],
        routed_department=triage1_data["routed_department"],
        reasoning=triage1_data["reasoning"],
        recommended_actions=triage1_data["recommended_actions"],
        timestamp=now - timedelta(days=5)
    )
    db.add(triage1)

    ev1 = Evidence(
        report_id=rep1.report_id,
        file_name="evidence_hallway_chat.webp",
        file_path=str(settings.UPLOAD_FOLDER / "evidence_seed_1.webp"),
        file_type="image/webp",
        file_size_kb=245,
        exif_stripped=True,
        metadata_summary="Purged 5 metadata headers: GPS coordinates, iPhone Camera Make/Model, SubSecTime tags erased.",
        uploaded_at=now - timedelta(days=5)
    )
    db.add(ev1)

    case1 = Case(
        report_id=rep1.report_id,
        assigned_counselor_id=k12_counselor.user_id,
        case_status="AGREEMENT_MONITORING",
        case_notes="Initiated UC Main Child Protection Committee Protocol. Met with victim privately to assure safety. Contacted guardians for restorative circle consent.",
        opened_at=now - timedelta(days=4)
    )
    db.add(case1)
    db.commit()
    db.refresh(case1)

    med1 = MediationSession(
        case_id=case1.case_id,
        counselor_id=k12_counselor.user_id,
        pre_conference_done=True,
        victim_readiness=4,
        offender_accountability=4,
        power_imbalance_safe=True,
        voluntary_consent=True,
        pre_conference_notes="Both UC Main students willing to participate in facilitated restorative dialogue. Offender acknowledged improper conduct and expressed remorse.",
        conference_schedule=now - timedelta(days=2),
        session_outcome="CONSENSUS_REACHED",
        facilitator_notes="Productive 45-minute mediation circle at UC Main Guidance Office. Offender apologized genuinely. Victim agreed to reconciliation terms under counselor guidance.",
        agreement_terms="Offender commits to formal written apology, 10 hours positive campus peer mentoring, and zero further hallway interactions during lunch periods.",
        follow_up_date=now + timedelta(days=12),
        status="COMPLETED",
        created_at=now - timedelta(days=3)
    )
    db.add(med1)

    agr1 = BehavioralAgreement(
        case_id=case1.case_id,
        title="UC Main Grade 9 Restorative Repair & Safe Conduct Agreement",
        offender_commitments="1. Written apology submitted to UC Main CPC Counselor.\n2. Respect personal space in cafeteria and 3rd floor hallways.\n3. Attend bi-weekly counseling check-in.",
        repair_actions="10 hours peer support assistance in UC Main Campus Library + Peace Circle reflections.",
        monitoring_frequency="Bi-weekly",
        target_completion_date=now + timedelta(days=25),
        compliance_status="IN_PROGRESS",
        last_check_in=now - timedelta(days=1),
        check_in_notes="First check-in completed. No new negative incidents reported."
    )
    db.add(agr1)

    msg1 = CaseMessage(
        report_id=rep1.report_id,
        sender_type="COUNSELOR",
        sender_name="Maria Corazon Dela Cruz (UC CPC Counselor)",
        message_text="Hello, thank you for trusting BraveSpace AI at University of Cebu. Your report has been triaged and our Child Protection Committee has assigned me to your case. We are actively ensuring your safety.",
        created_at=now - timedelta(days=4)
    )
    msg2 = CaseMessage(
        report_id=rep1.report_id,
        sender_type="STUDENT",
        sender_name="Anonymous Student",
        message_text="Thank you Ma'am. The cafeteria situation at UC Main was much calmer yesterday. I appreciate the quick response.",
        created_at=now - timedelta(days=1)
    )
    db.add_all([msg1, msg2])

    # Incident 2: UC Banilad Campus - Cyberbullying in Class Group Chat (In Pre-Conference)
    token2 = "BSA-2026-R4M17"
    desc2 = "Someone created a fake account and posted altered photos of me in our UC Banilad section's Messenger group chat, saying I cheated on the quarterly exams. The posts are getting shared across sections."
    rep2 = IncidentReport(
        school_id=uc_banilad.school_id,
        anonymous_token=token2,
        title="Defamatory Fake Account & Cyberbullying on Messenger GC (UC Banilad)",
        description=desc2,
        bullying_type="Cyber",
        location="Online",
        frequency="A few times",
        date_of_incident=(now - timedelta(days=2)).strftime("%Y-%m-%d"),
        educational_level="K12_BasicEd",
        status="PRE_CONFERENCE",
        created_at=now - timedelta(days=2)
    )
    db.add(rep2)
    db.commit()
    db.refresh(rep2)

    triage2_data = analyze_incident_report(desc2, "Cyber", "Online", "A few times", "K12_BasicEd", has_image_evidence=True)
    triage2 = AITriage(
        report_id=rep2.report_id,
        severity_level=triage2_data["severity_level"],
        threat_score=triage2_data["threat_score"],
        sentiment_score=triage2_data["sentiment_score"],
        text_analysis=triage2_data["text_analysis"],
        image_analysis=triage2_data["image_analysis"],
        categorization=triage2_data["categorization"],
        confidence_score=triage2_data["confidence_score"],
        routed_department=triage2_data["routed_department"],
        reasoning=triage2_data["reasoning"],
        recommended_actions=triage2_data["recommended_actions"],
        timestamp=now - timedelta(days=2)
    )
    db.add(triage2)

    ev2 = Evidence(
        report_id=rep2.report_id,
        file_name="evidence_cyber_screenshot.webp",
        file_path=str(settings.UPLOAD_FOLDER / "evidence_seed_2.webp"),
        file_type="image/webp",
        file_size_kb=310,
        exif_stripped=True,
        metadata_summary="Purged device identifiers, screenshot timestamps, and EXIF camera tags.",
        uploaded_at=now - timedelta(days=2)
    )
    db.add(ev2)

    case2 = Case(
        report_id=rep2.report_id,
        assigned_counselor_id=k12_counselor.user_id,
        case_status="PRE_CONFERENCE",
        case_notes="Cyberbullying triage confirmed at UC Banilad. Class adviser alerted to preserve screenshots. Conducting pre-conference intake.",
        opened_at=now - timedelta(days=1)
    )
    db.add(case2)
    db.commit()
    db.refresh(case2)

    med2 = MediationSession(
        case_id=case2.case_id,
        counselor_id=k12_counselor.user_id,
        pre_conference_done=False,
        victim_readiness=3,
        offender_accountability=3,
        power_imbalance_safe=True,
        voluntary_consent=True,
        pre_conference_notes="Intake scheduled at UC Banilad guidance office. Working with campus IT coordinator on fake account takedown request.",
        status="SCHEDULED",
        created_at=now - timedelta(days=1)
    )
    db.add(med2)

    # Incident 3: UC LM Campus - College OSA Extortion & Threat (Critical Triage)
    token3 = "BSA-2026-C9V33"
    desc3 = "A senior student from another engineering block at UC LM Campus is threatening to beat me up and dox my home address unless I give him our group capstone source code. He sent threatening voice messages and said he will wait for me at the campus gate."
    rep3 = IncidentReport(
        school_id=uc_lm.school_id,
        anonymous_token=token3,
        title="Extortion and Physical Threats regarding Capstone at UC LM Campus",
        description=desc3,
        bullying_type="Physical",
        location="Classroom / Off-Campus Gate",
        frequency="Ongoing",
        date_of_incident=(now - timedelta(hours=10)).strftime("%Y-%m-%d"),
        educational_level="College_OSA",
        status="ASSIGNED",
        created_at=now - timedelta(hours=10)
    )
    db.add(rep3)
    db.commit()
    db.refresh(rep3)

    triage3_data = analyze_incident_report(desc3, "Physical", "Off-Campus Gate", "Ongoing", "College_OSA", has_image_evidence=False)
    triage3 = AITriage(
        report_id=rep3.report_id,
        severity_level="Critical",
        threat_score=92,
        sentiment_score=-0.91,
        text_analysis=triage3_data["text_analysis"],
        image_analysis=triage3_data["image_analysis"],
        categorization="Physical Bullying / Extortion (RA 10627 & Safe Spaces Act)",
        confidence_score=0.96,
        routed_department="College_OSA",
        reasoning="Critical threat matrix triggered: Physical violence threat + extortion of academic property detected at UC LM campus gate.",
        recommended_actions="1. Deploy UC LM security escort.\n2. Summon OSA Grievance Committee.\n3. Issue immediate No-Contact Order.",
        timestamp=now - timedelta(hours=10)
    )
    db.add(triage3)

    case3 = Case(
        report_id=rep3.report_id,
        assigned_counselor_id=osa_counselor.user_id,
        case_status="ACTIVE",
        case_notes="CRITICAL ALERT: UC LM Campus Security Office notified for perimeter monitoring at Gate 2. Emergency safety conference initiated.",
        opened_at=now - timedelta(hours=8)
    )
    db.add(case3)

    # Incident 4: UC METC Maritime Campus - Resolved Physical Case with DepEd RA 10627 Filing
    token4 = "BSA-2026-P2L88"
    desc4 = "A 7th grader at UC METC was shoved inside the gym locker area during PE class causing a minor scrape on his elbow."
    rep4 = IncidentReport(
        school_id=uc_metc.school_id,
        anonymous_token=token4,
        title="Locker Area Shoving Incident during PE Class at UC METC",
        description=desc4,
        bullying_type="Physical",
        location="Restroom / Locker Room",
        frequency="Once",
        date_of_incident=(now - timedelta(days=14)).strftime("%Y-%m-%d"),
        educational_level="K12_BasicEd",
        status="RESOLVED",
        created_at=now - timedelta(days=14)
    )
    db.add(rep4)
    db.commit()
    db.refresh(rep4)

    triage4_data = analyze_incident_report(desc4, "Physical", "Restroom / Locker Room", "Once", "K12_BasicEd", has_image_evidence=False)
    triage4 = AITriage(
        report_id=rep4.report_id,
        severity_level="Moderate",
        threat_score=48,
        sentiment_score=-0.50,
        text_analysis=triage4_data["text_analysis"],
        image_analysis=triage4_data["image_analysis"],
        categorization="Physical Bullying (RA 10627 Sec. 2a)",
        confidence_score=0.91,
        routed_department="K12_BasicEd",
        reasoning="Physical contact verified in isolated locker space. Single occurrence suitable for restorative mediation.",
        recommended_actions="Facilitate restorative circle and monitor PE class supervision at UC METC.",
        timestamp=now - timedelta(days=14)
    )
    db.add(triage4)

    case4 = Case(
        report_id=rep4.report_id,
        assigned_counselor_id=k12_counselor.user_id,
        case_status="RESOLVED",
        case_notes="Restorative mediation successfully concluded at UC METC Guidance Office. Both students and parents participated.",
        closure_summary="Complete resolution achieved. Repair agreement fulfilled 100% with no recurring incidents over 14-day monitoring period. DepEd compliance report generated.",
        opened_at=now - timedelta(days=13),
        resolved_at=now - timedelta(days=1)
    )
    db.add(case4)
    db.commit()
    db.refresh(case4)

    med4 = MediationSession(
        case_id=case4.case_id,
        counselor_id=k12_counselor.user_id,
        pre_conference_done=True,
        victim_readiness=5,
        offender_accountability=5,
        power_imbalance_safe=True,
        voluntary_consent=True,
        pre_conference_notes="Both students expressed willingness to reconcile.",
        conference_schedule=now - timedelta(days=10),
        session_outcome="CONSENSUS_REACHED",
        facilitator_notes="Handshake and restitution agreement signed at UC METC.",
        agreement_terms="Apology letter delivered; mutual respect pact in sports activities.",
        follow_up_date=now - timedelta(days=1),
        status="COMPLETED",
        created_at=now - timedelta(days=12)
    )
    db.add(med4)

    agr4 = BehavioralAgreement(
        case_id=case4.case_id,
        title="UC METC Locker Room Conduct & Sportsmanship Compact",
        offender_commitments="Respect PE locker boundaries; assist PE teacher with equipment organization for 1 week.",
        repair_actions="Apology delivered and peer cooperation restored.",
        monitoring_frequency="Weekly",
        target_completion_date=now - timedelta(days=1),
        compliance_status="FULFILLED",
        last_check_in=now - timedelta(days=1),
        check_in_notes="100% satisfied. PE teacher confirmed exemplary attitude."
    )
    db.add(agr4)

    # Initial Compliance PDF generation for UC Main
    try:
        rep4_dict = {
            "anonymous_token": token4,
            "created_at": (now - timedelta(days=14)).strftime("%B %d, %Y"),
            "status": "RESOLVED",
            "school_name": "University of Cebu - METC Campus",
            "severity_level": "Moderate",
            "categorization": "Physical Bullying (RA 10627 Sec. 2a)",
            "location": "Restroom / Locker Room",
            "frequency": "Once",
            "description": desc4,
            "reasoning": "Physical contact verified in isolated locker space at UC METC. Single occurrence resolved under CPC protocols."
        }
        med4_dict = {
            "pre_conference_done": True,
            "pre_conference_notes": "Both students willing to participate in facilitated dialogue.",
            "session_outcome": "CONSENSUS_REACHED",
            "facilitator_notes": "Handshake and restitution agreement signed."
        }
        case4_dict = {
            "agreement_terms": "Apology letter delivered; mutual respect pact in sports activities."
        }
        pdf_fn, pdf_fp, _ = generate_deped_ra10627_pdf(rep4_dict, case4_dict, med4_dict)
        
        comp1 = ComplianceReport(
            school_id=uc_metc.school_id,
            user_id=k12_counselor.user_id,
            report_type="DEPED_RA10627",
            report_period="SY 2025-2026 Quarter 1",
            total_cases=4,
            deped_aligned=True,
            file_path=pdf_fp,
            generated_at=now - timedelta(days=1)
        )
        db.add(comp1)
    except Exception as e:
        print(f"Sample PDF seed notice: {e}")

    # Audit Logs
    audit1 = AuditLog(
        user_id=admin_user.user_id,
        user_email=admin_user.email,
        action="SYSTEM_INIT",
        module="SYSTEM",
        ip_address="127.0.0.1",
        details="BraveSpace AI deployed for University of Cebu System with DepEd RA 10627 & Safe Spaces compliance.",
        timestamp=now - timedelta(days=6)
    )
    audit2 = AuditLog(
        user_id=k12_counselor.user_id,
        user_email=k12_counselor.email,
        action="CREATE_AGREEMENT",
        module="RESTORATIVE_JUSTICE",
        ip_address="192.168.1.45",
        details=f"Created Behavioral Repair Agreement for Case {token1} at UC Main",
        timestamp=now - timedelta(days=2)
    )
    audit3 = AuditLog(
        user_id=k12_counselor.user_id,
        user_email=k12_counselor.email,
        action="RESOLVE_CASE",
        module="CASE_MANAGEMENT",
        ip_address="192.168.1.45",
        details=f"Marked Case {token4} as RESOLVED following fulfilled restorative repair compact at UC METC.",
        timestamp=now - timedelta(days=1)
    )
    db.add_all([audit1, audit2, audit3])

    db.commit()
    db.close()
    ensure_demo_students_seeded()
    print("University of Cebu schools and cases successfully seeded!")


def ensure_demo_students_seeded():
    """
    Idempotently ensures University of Cebu - Main Campus verified student accounts
    (plus 1 non-UC-Main student for campus restriction testing) exist in the database.
    """
    db = SessionLocal()
    try:
        uc_main = db.query(School).filter(School.code == "UC-MAIN").first()
        if not uc_main:
            uc_main = db.query(School).first()
        uc_banilad = db.query(School).filter(School.code == "UC-BANILAD").first()

        if not uc_main:
            return

        # Migrate any legacy hyphenated demo IDs to real UC 8-9 digit numeric School IDs
        legacy_map = {
            "2026-0001": ("23804800", "23804800@uc.edu.ph"),
            "2026-0002": ("237842451", "237842451@uc.edu.ph"),
            "2026-0003": ("23819402", "23819402@uc.edu.ph"),
            "2026-9999": ("24909999", "24909999@uc.edu.ph"),
        }
        migrated = False
        for old_id, (new_id, new_email) in legacy_map.items():
            old_user = db.query(User).filter(User.student_id_number == old_id).first()
            if old_user:
                conflict = db.query(User).filter(User.student_id_number == new_id).first()
                if not conflict:
                    old_user.student_id_number = new_id
                    old_user.email = new_email
                    migrated = True
        if migrated:
            db.commit()

        demo_students = [
            {
                "school_id": uc_main.school_id,
                "first_name": "Juan",
                "last_name": "Dela Cruz",
                "email": "23804800@uc.edu.ph",
                "student_id_number": "23804800",
                "age": 17,
                "grade_section": "Grade 11 STEM - Curie",
                "department": "K12_BasicEd",
                "campus_code": "UC-MAIN",
                "password": "StudentPass123!",
                "must_set_password": False,
            },
            {
                "school_id": uc_main.school_id,
                "first_name": "Maria Clara",
                "last_name": "Reyes",
                "email": "237842451@uc.edu.ph",
                "student_id_number": "237842451",
                "age": 20,
                "grade_section": "BSIT 3rd Year - Section A",
                "department": "College_OSA",
                "campus_code": "UC-MAIN",
                "password": "StudentPass123!",
                "must_set_password": False,
            },
            {
                "school_id": uc_main.school_id,
                "first_name": "Miguel",
                "last_name": "Santos",
                "email": "23819402@uc.edu.ph",
                "student_id_number": "23819402",
                "age": 15,
                "grade_section": "Grade 9 - Rizal",
                "department": "K12_BasicEd",
                "campus_code": "UC-MAIN",
                "password": "StudentPass123!",
                "must_set_password": False,
            },
            {
                "school_id": uc_main.school_id,
                "first_name": "Andrea Mae",
                "last_name": "Villanueva",
                "email": "23850123@uc.edu.ph",
                "student_id_number": "23850123",
                "age": 19,
                "grade_section": "BSIT 2nd Year - Section B",
                "department": "College_OSA",
                "campus_code": "UC-MAIN",
                "password": "PendingActivationTemp!",
                "must_set_password": True,
            },
        ]

        if uc_banilad:
            demo_students.append({
                "school_id": uc_banilad.school_id,
                "first_name": "Carlo",
                "last_name": "Villanueva",
                "email": "24909999@uc.edu.ph",
                "student_id_number": "24909999",
                "age": 19,
                "grade_section": "BSCS 2nd Year - Banilad",
                "department": "College_OSA",
                "campus_code": "UC-BANILAD",
                "password": "StudentPass123!",
                "must_set_password": False,
            })

        added = False
        for s in demo_students:
            exists = db.query(User).filter(
                (User.student_id_number == s["student_id_number"]) | (User.email == s["email"])
            ).first()
            if not exists:
                db.add(User(
                    school_id=s["school_id"],
                    first_name=s["first_name"],
                    last_name=s["last_name"],
                    email=s["email"],
                    password_hash=get_password_hash(s["password"]),
                    role="Student",
                    department=s["department"],
                    student_id_number=s["student_id_number"],
                    age=s.get("age"),
                    grade_section=s["grade_section"],
                    campus_code=s["campus_code"],
                    must_set_password=s.get("must_set_password", False),
                    is_active=True,
                ))
                added = True
            elif exists.age is None and s.get("age") is not None:
                exists.age = s.get("age")
                added = True
        if added:
            db.commit()
            print("Verified UC Main Campus demo student accounts seeded.")
    except Exception as err:
        print(f"Student seed notice: {err}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_database(force_reseed=True)
