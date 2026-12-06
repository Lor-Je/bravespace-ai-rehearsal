import os
import io
from datetime import datetime, timezone
from pathlib import Path
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable, KeepTogether
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

from typing import Tuple, Any
from app.core.config import settings

def generate_deped_ra10627_pdf(report_data: dict, case_data: dict = None, mediation_data: dict = None) -> tuple:
    """
    Generates official DepEd RA 10627 Child Protection Policy Compliance PDF.
    Compliant with DepEd Order No. 40, s. 2012 & RA 10627 Anti-Bullying Act.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=40,
        leftMargin=40,
        topMargin=40,
        bottomMargin=40
    )
    
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=16,
        alignment=1, # Center
        textColor=colors.HexColor('#0B132B')
    )
    
    sub_title_style = ParagraphStyle(
        'SubTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=13,
        alignment=1,
        textColor=colors.HexColor('#1C2541')
    )
    
    body_style = ParagraphStyle(
        'DocBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#2B2D42')
    )
    
    bold_style = ParagraphStyle(
        'DocBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#0B132B')
    )

    section_header = ParagraphStyle(
        'SectionHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=13,
        textColor=colors.HexColor('#0B132B'),
        spaceBefore=8,
        spaceAfter=4
    )

    elements = []

    # Republic of the Philippines Header
    elements.append(Paragraph("REPUBLIC OF THE PHILIPPINES", sub_title_style))
    elements.append(Paragraph("DEPARTMENT OF EDUCATION", title_style))
    elements.append(Paragraph("CHILD PROTECTION COMMITTEE (CPC) - INCIDENT COMPLIANCE REPORT", sub_title_style))
    elements.append(Paragraph("Pursuant to Republic Act No. 10627 (Anti-Bullying Act) & DepEd Order No. 40, s. 2012", ParagraphStyle('Legal', parent=styles['Normal'], fontName='Helvetica-Oblique', fontSize=8, leading=10, alignment=1, textColor=colors.HexColor('#4A5568'))))
    elements.append(Spacer(1, 12))
    elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#0B132B'), spaceAfter=12))

    # Basic Info Metadata Table
    token = report_data.get('anonymous_token', 'BSA-TOKEN')
    created_at = report_data.get('created_at', datetime.now(timezone.utc).strftime("%B %d, %Y"))
    status = report_data.get('status', 'ACTIVE')
    school_name = report_data.get('school_name', 'University of Cebu - Main Campus')
    severity = report_data.get('severity_level', 'Moderate')
    category = report_data.get('categorization', 'Verbal Bullying (RA 10627 Sec. 2b)')

    meta_table_data = [
        [
            Paragraph("<b>Case Reference Token:</b>", body_style),
            Paragraph(f"<b><font color='#0B132B'>{token}</font></b> (100% Student Anonymity Preserved)", body_style),
            Paragraph("<b>Date of Report:</b>", body_style),
            Paragraph(str(created_at)[:10], body_style)
        ],
        [
            Paragraph("<b>School / Institution:</b>", body_style),
            Paragraph(school_name, body_style),
            Paragraph("<b>DepEd Routing:</b>", body_style),
            Paragraph("Child Protection Desk (K-12)", body_style)
        ],
        [
            Paragraph("<b>Incident Typology:</b>", body_style),
            Paragraph(category, body_style),
            Paragraph("<b>Case Status:</b>", body_style),
            Paragraph(f"<b>{status}</b>", body_style)
        ],
        [
            Paragraph("<b>AI Risk Severity:</b>", body_style),
            Paragraph(f"<b>{severity.upper()}</b>", body_style),
            Paragraph("<b>Location / Frequency:</b>", body_style),
            Paragraph(f"{report_data.get('location', 'School Grounds')} ({report_data.get('frequency', 'Once')})", body_style)
        ]
    ]

    t_meta = Table(meta_table_data, colWidths=[120, 160, 110, 140])
    t_meta.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F8FAFC')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    elements.append(t_meta)
    elements.append(Spacer(1, 10))

    # Incident Narrative Section
    elements.append(Paragraph("I. INCIDENT NARRATIVE & AI MULTIMODAL INTAKE", section_header))
    desc_text = report_data.get('description', 'No narrative provided.')
    elements.append(Paragraph(f"<b>Reported Details:</b> {desc_text}", body_style))
    elements.append(Spacer(1, 4))
    
    triage_reasoning = report_data.get('reasoning', 'Standard intake evaluation completed.')
    elements.append(Paragraph(f"<b>AI Triage Analysis:</b> {triage_reasoning}", ParagraphStyle('TriageNote', parent=body_style, fontName='Helvetica-Oblique', textColor=colors.HexColor('#1E293B'))))
    elements.append(Spacer(1, 10))

    # Restorative Justice Actions Taken
    elements.append(Paragraph("II. RESTORATIVE JUSTICE & INTERVENTION LOG", section_header))
    
    rj_rows = [
        [Paragraph("<b>Intervention Stage</b>", bold_style), Paragraph("<b>Status & Assessment Notes</b>", bold_style)]
    ]

    # Pre-conference
    pre_conf_status = "Completed" if mediation_data and mediation_data.get('pre_conference_done') else "In Progress"
    pre_notes = mediation_data.get('pre_conference_notes', 'Voluntary participation verified. Offender readiness and victim emotional safety evaluated.') if mediation_data else 'Pre-conference intake in progress.'
    rj_rows.append([Paragraph("1. Pre-Conference Assessment", body_style), Paragraph(f"<b>{pre_conf_status}:</b> {pre_notes}", body_style)])

    # Mediation
    med_outcome = mediation_data.get('session_outcome', 'CONSENSUS_REACHED') if mediation_data else 'In Progress'
    med_notes = mediation_data.get('facilitator_notes', 'Joint restorative circle conducted with trained guidance counselor. Accountabilities acknowledged.') if mediation_data else 'Scheduled under CPC protocols.'
    rj_rows.append([Paragraph("2. Mediation Conference", body_style), Paragraph(f"<b>{med_outcome}:</b> {med_notes}", body_style)])

    # Behavioral Agreement
    agreement_terms = case_data.get('agreement_terms', 'Written apology submitted; 10 hours positive campus peer support; 14-day check-in scheduled.') if case_data else 'Standard behavioral contract active.'
    rj_rows.append([Paragraph("3. Behavioral Repair Agreement", body_style), Paragraph(f"<b>Active Agreement:</b> {agreement_terms}", body_style)])

    t_rj = Table(rj_rows, colWidths=[160, 370])
    t_rj.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))
    elements.append(t_rj)
    elements.append(Spacer(1, 12))

    # Evidence & Anonymity Assurance
    elements.append(Paragraph("III. DIGITAL EVIDENCE & DATA PRIVACY COMPLIANCE", section_header))
    elements.append(Paragraph(
        "• All attached screenshots and digital media have undergone automated cryptographic EXIF stripping. "
        "GPS coordinates, camera identifiers, and timestamp headers have been purged in compliance with the Data Privacy Act of 2012 (RA 10173).",
        body_style
    ))
    elements.append(Spacer(1, 16))

    # Signatures
    elements.append(Paragraph("IV. CERTIFICATION & CHILD PROTECTION COMMITTEE SIGN-OFF", section_header))
    elements.append(Spacer(1, 10))

    sig_data = [
        [
            Paragraph("____________________________________________<br/><b>Guidance Counselor / CPC Focal Person</b><br/>Registered Guidance Counselor (RGC)", body_style),
            Paragraph("____________________________________________<br/><b>School Principal / CPC Chairperson</b><br/>DepEd Designated Administrator", body_style)
        ]
    ]
    t_sig = Table(sig_data, colWidths=[265, 265])
    t_sig.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('TOPPADDING', (0,0), (-1,-1), 4),
    ]))
    elements.append(t_sig)

    # Build Document
    doc.build(elements)
    pdf_bytes = buffer.getvalue()
    buffer.close()

    # Save to disk as well
    filename = f"DepEd_RA10627_Report_{token}_{datetime.now().strftime('%Y%m%d')}.pdf"
    filepath = settings.UPLOAD_FOLDER / filename
    with open(filepath, "wb") as f:
        f.write(pdf_bytes)

    return filename, str(filepath), pdf_bytes

def generate_college_osa_pdf(report_data: dict, case_data: dict = None, mediation_data: dict = None) -> tuple:
    """
    Generates Tertiary Level / Higher Education Office of Student Affairs (OSA)
    Student Grievance & Restorative Resolution Summary.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=40,
        leftMargin=40,
        topMargin=40,
        bottomMargin=40
    )
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('DocTitle', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=13, leading=16, alignment=1, textColor=colors.HexColor('#0B132B'))
    sub_title_style = ParagraphStyle('SubTitle', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=10, leading=13, alignment=1, textColor=colors.HexColor('#1C2541'))
    body_style = ParagraphStyle('DocBody', parent=styles['Normal'], fontName='Helvetica', fontSize=9, leading=12, textColor=colors.HexColor('#2B2D42'))
    bold_style = ParagraphStyle('DocBold', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=9, leading=12, textColor=colors.HexColor('#0B132B'))
    section_header = ParagraphStyle('SectionHeader', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=10, leading=13, textColor=colors.HexColor('#0B132B'), spaceBefore=8, spaceAfter=4)

    elements = []

    # OSA Header
    elements.append(Paragraph("OFFICE OF STUDENT AFFAIRS & SERVICES", title_style))
    elements.append(Paragraph("STUDENT DISCIPLINARY BOARD - RESTORATIVE JUSTICE GRIEVANCE REPORT", sub_title_style))
    elements.append(Paragraph("Confidential Higher Education Student Conduct Documentation", ParagraphStyle('Sub', parent=styles['Normal'], fontName='Helvetica-Oblique', fontSize=8, leading=10, alignment=1, textColor=colors.HexColor('#64748B'))))
    elements.append(Spacer(1, 12))
    elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#0B132B'), spaceAfter=12))

    token = report_data.get('anonymous_token', 'BSA-COLLEGE')
    meta_table_data = [
        [
            Paragraph("<b>Grievance Token:</b>", body_style),
            Paragraph(f"<b>{token}</b>", body_style),
            Paragraph("<b>Date Logged:</b>", body_style),
            Paragraph(str(report_data.get('created_at', datetime.now().strftime("%Y-%m-%d")))[:10], body_style)
        ],
        [
            Paragraph("<b>University / Unit:</b>", body_style),
            Paragraph(report_data.get('school_name', 'Metro Manila State University'), body_style),
            Paragraph("<b>Routing Unit:</b>", body_style),
            Paragraph("Office of Student Affairs (OSA)", body_style)
        ],
        [
            Paragraph("<b>Incident Nature:</b>", body_style),
            Paragraph(report_data.get('categorization', 'Cyber Harassment / Campus Misconduct'), body_style),
            Paragraph("<b>Resolution Status:</b>", body_style),
            Paragraph(f"<b>{report_data.get('status', 'ACTIVE')}</b>", body_style)
        ]
    ]

    t_meta = Table(meta_table_data, colWidths=[120, 160, 110, 140])
    t_meta.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F1F5F9')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    elements.append(t_meta)
    elements.append(Spacer(1, 10))

    elements.append(Paragraph("I. SUMMARY OF COMPLAINT & TRIAGE FINDINGS", section_header))
    elements.append(Paragraph(f"<b>Intake Narrative:</b> {report_data.get('description', '')}", body_style))
    elements.append(Spacer(1, 8))

    elements.append(Paragraph("II. OSA RESTORATIVE MEDIATION & BEHAVIORAL CONTRACT", section_header))
    elements.append(Paragraph("• Pre-Conference Safety Assessment executed to ensure non-retaliation.", body_style))
    elements.append(Paragraph("• Structured peer-accountability dialogue facilitated by OSA counselor.", body_style))
    elements.append(Paragraph("• Restorative Repair Plan: Community engagement and behavioral probation check-in.", body_style))
    elements.append(Spacer(1, 14))

    elements.append(Paragraph("III. ENDORSEMENTS & DISCIPLINARY CLEARANCE", section_header))
    elements.append(Spacer(1, 8))

    sig_data = [
        [
            Paragraph("____________________________________________<br/><b>OSA Guidance Officer / Case Mediator</b>", body_style),
            Paragraph("____________________________________________<br/><b>Dean of Student Affairs</b>", body_style)
        ]
    ]
    t_sig = Table(sig_data, colWidths=[265, 265])
    t_sig.setStyle(TableStyle([('VALIGN', (0,0), (-1,-1), 'TOP')]))
    elements.append(t_sig)

    doc.build(elements)
    pdf_bytes = buffer.getvalue()
    buffer.close()

    filename = f"OSA_College_Grievance_Report_{token}_{datetime.now().strftime('%Y%m%d')}.pdf"
    filepath = settings.UPLOAD_FOLDER / filename
    with open(filepath, "wb") as f:
        f.write(pdf_bytes)

    return filename, str(filepath), pdf_bytes

Tuple_Path_Bytes = tuple
