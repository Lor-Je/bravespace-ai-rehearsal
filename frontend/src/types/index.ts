export type SeverityLevel = 'Low' | 'Moderate' | 'High' | 'Critical';
export type BullyingType = 'Physical' | 'Verbal' | 'Cyber' | 'Social' | 'Sexual' | 'Other';
export type IncidentFrequency = 'Once' | 'A few times' | 'Many times' | 'Ongoing';
export type DepartmentType = 'K12_BasicEd' | 'College_OSA' | 'System_Admin' | 'All';
export type CaseStatus = 'PENDING' | 'TRIAGED' | 'ASSIGNED' | 'ACTIVE' | 'PRE_CONFERENCE' | 'MEDIATION' | 'AGREEMENT_MONITORING' | 'RESOLVED' | 'CLOSED' | 'DISMISSED' | 'QUARANTINED';
export type UserRole = 'Student' | 'Counselor' | 'Admin';

export interface School {
  school_id: number;
  name: string;
  code: string;
  address?: string;
}

export interface User {
  user_id: number;
  school_id?: number;
  first_name: string;
  last_name: string;
  email: string;
  role: 'Admin' | 'Counselor' | 'Student';
  department: 'K12_BasicEd' | 'College_OSA' | 'System_Admin';
  student_id_number?: string;
  age?: number | null;
  grade_section?: string;
  campus_code?: string;
  must_set_password?: boolean;
  is_active: boolean;
  created_at?: string;
}

export interface StudentLookupResult {
  student_id_number: string;
  first_name: string;
  last_name: string;
  age?: number | null;
  grade_section?: string | null;
  department: 'K12_BasicEd' | 'College_OSA' | string;
  campus_code: string;
  must_set_password: boolean;
}

export interface WeeklyQuota {
  weekly_limit: number;
  reports_used_this_week: number;
  reports_remaining_this_week: number;
  next_reset_at?: string | null;
}

export interface Persona {
  user_id: number;
  name: string;
  email: string;
  role: 'Admin' | 'Counselor' | 'Student';
  department: string;
  school_id?: number;
}

export interface AITriage {
  analysis_id?: number;
  report_id?: number;
  severity_level: SeverityLevel;
  threat_score: number;
  credibility_score?: number;
  authenticity_assessment?: string;
  image_authenticity?: 'AUTHENTIC_CAPTURE' | 'SUSPECTED_INTERNET_STOCK' | 'FAKED_CHAT_GENERATOR' | 'NO_EVIDENCE_ATTACHED';
  web_forensics_notes?: string;
  sentiment_score: number;
  text_analysis?: string;
  image_analysis?: string;
  categorization: string;
  confidence_score: number;
  routed_department: 'K12_BasicEd' | 'College_OSA';
  reasoning?: string;
  recommended_actions?: string;
  timestamp?: string;
}

export interface Evidence {
  evidence_id: number;
  file_name: string;
  file_path: string;
  file_type: string;
  file_size_kb: number;
  exif_stripped: boolean;
  metadata_summary?: string;
  uploaded_at: string;
}

export interface CaseMessage {
  message_id: number;
  report_id?: number;
  sender_type: 'STUDENT' | 'COUNSELOR' | 'AI' | 'SYSTEM';
  sender_name: string;
  message_text: string;
  created_at: string;
}

export interface MediationSession {
  mediation_id?: number;
  case_id: number;
  pre_conference_done: boolean;
  victim_readiness: number;
  offender_accountability: number;
  power_imbalance_safe: boolean;
  voluntary_consent: boolean;
  pre_conference_notes?: string;
  conference_schedule?: string;
  session_outcome: 'PENDING' | 'CONSENSUS_REACHED' | 'PARTIAL_AGREEMENT' | 'REFERRED_TO_DISCIPLINARY';
  facilitator_notes?: string;
  agreement_terms?: string;
  follow_up_date?: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'POSTPONED' | 'CANCELLED';
}

export interface BehavioralAgreement {
  agreement_id?: number;
  case_id: number;
  title: string;
  offender_commitments: string;
  repair_actions: string;
  monitoring_frequency: string;
  target_completion_date?: string;
  compliance_status: 'IN_PROGRESS' | 'FULFILLED' | 'BREACHED';
  last_check_in?: string;
  check_in_notes?: string;
}

export interface CaseSummary {
  case_id: number;
  report_id: number;
  anonymous_token: string;
  title?: string;
  description: string;
  bullying_type: BullyingType;
  location: string;
  frequency: IncidentFrequency;
  date_of_incident?: string;
  educational_level: 'K12_BasicEd' | 'College_OSA';
  case_status: CaseStatus;
  report_status: string;
  created_at: string;
  opened_at?: string;
  resolved_at?: string;
  assigned_counselor_id?: number;
  assigned_counselor_name?: string;
  severity_level: SeverityLevel;
  threat_score: number;
  credibility_score?: number;
  authenticity_assessment?: string;
  categorization: string;
  routed_department: 'K12_BasicEd' | 'College_OSA';
  has_evidence: boolean;
  evidence_count: number;
}

export interface CaseDetail extends CaseSummary {
  school_id: number;
  school_name: string;
  case_notes?: string;
  closure_summary?: string;
  triage?: AITriage;
  evidences: Evidence[];
  mediation?: MediationSession;
  agreement?: BehavioralAgreement;
  messages: CaseMessage[];
  ai_chat_active?: boolean;
  // Whistleblower voluntary disclosure
  is_identity_revealed?: boolean;
  revealed_name?: string;
  revealed_grade_section?: string;
  revealed_contact?: string;
  preferred_contact_method?: string;
  revealed_notes?: string;
  revealed_at?: string;
  // Staff Commitment & Custody Pledge
  staff_committed_at?: string;
  staff_commitment_notes?: string;
  primary_lead_desk?: string;
  // Civil Security Unit (CSU) Physical Escort
  csu_dispatched?: boolean;
  csu_dispatch_notes?: string;
  csu_dispatched_at?: string;
}

export interface TimelineStep {
  step: number;
  title: string;
  description: string;
  completed: boolean;
  timestamp?: string | null;
}

export interface SupportHotline {
  name: string;
  number: string;
  available: string;
}

export interface PublicReportStatus {
  anonymous_token: string;
  school_name: string;
  bullying_type: BullyingType;
  location: string;
  frequency: IncidentFrequency;
  date_of_incident?: string;
  educational_level: string;
  status: string;
  created_at: string;
  severity_level: SeverityLevel;
  categorization: string;
  routed_department: string;
  assigned_counselor_name?: string;
  case_status: string;
  timeline: TimelineStep[];
  messages: CaseMessage[];
  support_hotlines: SupportHotline[];
  ai_chat_active?: boolean;
  // Whistleblower voluntary disclosure & staff commitment telemetry
  is_identity_revealed?: boolean;
  preferred_contact_method?: string;
  staff_committed_at?: string;
  staff_commitment_notes?: string;
  csu_dispatched?: boolean;
  csu_dispatch_notes?: string;
}

export interface ComplianceReportPreview {
  case_id: number;
  report_id: number;
  anonymous_token: string;
  school_name: string;
  campus_branch: string;
  educational_level: string;
  created_at: string;
  case_status: string;
  incident_title: string;
  bullying_type: string;
  location: string;
  frequency: string;
  description: string;
  threat_score: number;
  severity_level: string;
  categorization: string;
  legal_basis: string;
  reasoning: string;
  is_identity_revealed: boolean;
  revealed_name?: string;
  revealed_grade_section?: string;
  preferred_contact_method?: string;
  pre_conference_done: boolean;
  victim_readiness?: number;
  offender_accountability?: number;
  power_imbalance_safe: boolean;
  pre_conference_notes?: string;
  mediation_schedule?: string;
  session_outcome: string;
  facilitator_notes?: string;
  agreement_terms?: string;
  agreement_title?: string;
  offender_commitments?: string;
  repair_actions?: string;
  monitoring_frequency?: string;
  compliance_status?: string;
  check_in_notes?: string;
  closure_summary?: string;
  resolved_at?: string;
  lead_counselor: string;
  cpc_focal_person: string;
  school_principal: string;
}

export interface AnalyticsOverview {
  total_reports: number;
  pending_triage: number;
  active_cases: number;
  resolved_cases: number;
  restorative_success_rate: number;
  avg_response_hours: number;
  critical_alerts_count: number;
  severity_distribution: Record<SeverityLevel, number>;
  bullying_type_distribution: Record<string, number>;
  monthly_trends: Array<{
    month: string;
    reports: number;
    resolved: number;
    restorative_rate: number;
  }>;
  department_distribution: Record<string, number>;
}

export interface AuditLog {
  log_id: number;
  user_id?: number;
  user_email?: string;
  action: string;
  module: string;
  ip_address: string;
  details?: string;
  timestamp: string;
}

export interface ComplianceHistoryItem {
  compliance_id: number;
  school_id: number;
  report_type: string;
  report_period: string;
  total_cases: number;
  generated_at: string;
  filename: string;
  download_url: string;
}

export interface SystemSettings {
  academic_year: string;
  academic_term: string;
  calendar_start_date: string;
  calendar_end_date: string;
  critical_alert_notifications: boolean;
  counselor_email_alerts: boolean;
  sms_hotline_relay: boolean;
  sla_response_threshold_hours: number;
  department_tags: string[];
  gemini_api_key?: string;
  gemini_model?: string;
}

