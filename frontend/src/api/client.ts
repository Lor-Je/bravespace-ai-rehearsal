import {
  User, Persona, CaseSummary, CaseDetail, PublicReportStatus,
  AnalyticsOverview, AuditLog, ComplianceHistoryItem, School, ComplianceReportPreview, WeeklyQuota, StudentLookupResult
} from '../types';

const API_BASE = '/api/v1';

export function getStoredToken(): string | null {
  return localStorage.getItem('bravespace_token');
}

export function setStoredToken(token: string) {
  localStorage.setItem('bravespace_token', token);
}

export function clearStoredToken() {
  localStorage.removeItem('bravespace_token');
  localStorage.removeItem('bravespace_user');
}

export function getStoredUser(): User | null {
  const u = localStorage.getItem('bravespace_user');
  return u ? JSON.parse(u) : null;
}

export function setStoredUser(user: User) {
  localStorage.setItem('bravespace_user', JSON.stringify(user));
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorDetail = 'An unexpected error occurred';
    try {
      const errJson = await response.json();
      errorDetail = errJson.detail || JSON.stringify(errJson);
    } catch {
      errorDetail = response.statusText;
    }
    throw new Error(errorDetail);
  }

  return response.json();
}

export const api = {
  // Auth
  login: async (email: string, password: string) => {
    const data = await request<{ access_token: string; token_type: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.access_token);
    setStoredUser(data.user);
    return data;
  },

  studentLookup: (studentIdNumber: string) =>
    request<StudentLookupResult>('/auth/student-lookup', {
      method: 'POST',
      body: JSON.stringify({ student_id_number: studentIdNumber }),
    }),

  studentActivate: async (studentIdNumber: string, newPassword: string) => {
    const data = await request<{ access_token: string; token_type: string; user: User; weekly_quota: WeeklyQuota }>('/auth/student-activate', {
      method: 'POST',
      body: JSON.stringify({ student_id_number: studentIdNumber, new_password: newPassword }),
    });
    setStoredToken(data.access_token);
    setStoredUser(data.user);
    return data;
  },

  studentLogin: async (studentIdNumber: string, password: string) => {
    const data = await request<{ access_token: string; token_type: string; user: User; weekly_quota: WeeklyQuota }>('/auth/student-login', {
      method: 'POST',
      body: JSON.stringify({ student_id_number: studentIdNumber, password }),
    });
    setStoredToken(data.access_token);
    setStoredUser(data.user);
    return data;
  },

  getStudentQuota: () => request<WeeklyQuota>('/reports/quota'),

  getProfile: () => request<User>('/auth/me'),
  getPersonas: () => request<Persona[]>('/auth/personas'),

  // Public / Student
  listSchools: () => request<School[]>('/reports/schools'),
  submitReport: (reportData: any) => request<{
    report_id: number;
    anonymous_token: string;
    status: string;
    message: string;
    severity_tier: string;
    threat_score: number;
    categorization: string;
    routed_department: string;
    reports_remaining_this_week?: number;
    created_at: string;
  }>('/reports', {
    method: 'POST',
    body: JSON.stringify(reportData),
  }),

  getPublicStatus: (token: string) => request<PublicReportStatus>(`/reports/status/${encodeURIComponent(token)}`),
  sendStudentMessage: (token: string, messageText: string) => request<any>(`/reports/status/${encodeURIComponent(token)}/messages`, {
    method: 'POST',
    body: JSON.stringify({ sender_type: 'STUDENT', message_text: messageText }),
  }),
  revealIdentity: (token: string, data: {
    revealed_name: string;
    revealed_grade_section: string;
    revealed_contact?: string;
    preferred_contact_method: string;
    revealed_notes?: string;
  }) => request<any>(`/reports/status/${encodeURIComponent(token)}/reveal-identity`, {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  // Evidence Upload & Stripping
  uploadEvidence: async (file: File, reportId = 0) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('report_id', String(reportId));

    const token = getStoredToken();
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}/evidence/upload`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Upload failed' }));
      throw new Error(err.detail || 'Upload failed');
    }
    return res.json();
  },

  // Cases Management
  listCases: (params?: { department?: string; severity?: string; status?: string; search?: string; tab?: string }) => {
    const query = new URLSearchParams();
    if (params?.department && params.department.toLowerCase() !== 'all') query.append('department', params.department);
    if (params?.severity && params.severity.toLowerCase() !== 'all') query.append('severity', params.severity);
    if (params?.status && params.status.toLowerCase() !== 'all') query.append('status', params.status);
    if (params?.search) query.append('search', params.search);
    if (params?.tab) query.append('tab', params.tab);
    return request<CaseSummary[]>(`/cases?${query.toString()}`);
  },

  getCaseDetails: (caseId: number) => request<CaseDetail>(`/cases/${caseId}`),
  updateCaseStatus: (caseId: number, status: string, notes?: string, closureSummary?: string) => request<any>(`/cases/${caseId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ case_status: status, case_notes: notes, closure_summary: closureSummary }),
  }),
  restoreQuarantine: (caseId: number) => request<any>(`/cases/${caseId}/restore-quarantine`, {
    method: 'POST',
  }),
  dismissCase: (caseId: number, data: { dismissal_reason?: string; dismissal_notes?: string }) => request<any>(`/cases/${caseId}/dismiss`, {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  assignCounselor: (caseId: number, counselorId: number) => request<any>(`/cases/${caseId}/assign`, {
    method: 'PUT',
    body: JSON.stringify({ counselor_id: counselorId }),
  }),
  sendCounselorMessage: (caseId: number, messageText: string) => request<any>(`/cases/${caseId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ sender_type: 'COUNSELOR', message_text: messageText }),
  }),
  toggleAiChat: (caseId: number, targetActive?: boolean) => {
    const url = targetActive !== undefined ? `/cases/${caseId}/toggle-ai-chat?target_active=${targetActive}` : `/cases/${caseId}/toggle-ai-chat`;
    return request<any>(url, { method: 'POST' });
  },
  commitToCase: (caseId: number, data: {
    staff_commitment_notes: string;
    initial_sla?: string;
    primary_lead_desk?: string;
    notify_student?: boolean;
  }) => request<any>(`/cases/${caseId}/commit`, {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  dispatchCSU: (caseId: number, data: {
    csu_dispatched: boolean;
    csu_dispatch_notes: string;
    campus_hotspots?: string;
  }) => request<any>(`/cases/${caseId}/dispatch-csu`, {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  // Restorative Justice
  submitPreConference: (caseId: number, data: {
    victim_readiness: number;
    offender_accountability: number;
    power_imbalance_safe: boolean;
    voluntary_consent: boolean;
    pre_conference_notes: string;
  }) => request<any>(`/restorative/cases/${caseId}/pre-conference`, {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  recordMediation: (caseId: number, data: {
    conference_schedule: string;
    session_outcome: string;
    facilitator_notes?: string;
    agreement_terms?: string;
    follow_up_date?: string;
    status: string;
  }) => request<any>(`/restorative/cases/${caseId}/mediation`, {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  createAgreement: (caseId: number, data: {
    title: string;
    offender_commitments: string;
    repair_actions: string;
    monitoring_frequency: string;
    target_completion_date?: string;
    compliance_status: string;
    check_in_notes?: string;
  }) => request<any>(`/restorative/cases/${caseId}/agreement`, {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  checkInAgreement: (agreementId: number, complianceStatus: string, checkInNotes: string) => request<any>(`/restorative/agreements/${agreementId}/check-in?compliance_status=${encodeURIComponent(complianceStatus)}&check_in_notes=${encodeURIComponent(checkInNotes)}`, {
    method: 'PUT',
  }),

  closeCase: (caseId: number, closureSummary: string, successRating = 5) => request<any>(`/restorative/cases/${caseId}/close`, {
    method: 'POST',
    body: JSON.stringify({ closure_summary: closureSummary, success_rating: successRating }),
  }),

  // AI Triage
  rerunTriage: (reportId: number) => request<any>(`/triage/re-analyze/${reportId}`, {
    method: 'POST',
  }),

  // Compliance & Analytics
  getAnalytics: (department?: string) => {
    const q = department && department.toLowerCase() !== 'all' ? `?department=${department}` : '';
    return request<AnalyticsOverview>(`/compliance/analytics${q}`);
  },

  generateCompliancePDF: (data: { school_id?: number; report_type: string; report_period: string; case_id?: number }) => request<{
    compliance_id: number;
    filename: string;
    report_type: string;
    download_url: string;
    message: string;
  }>('/compliance/generate-pdf', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  getCompliancePreview: (caseId: number) => request<ComplianceReportPreview>(`/compliance/preview/${caseId}`),

  listComplianceHistory: () => request<ComplianceHistoryItem[]>('/compliance/history'),

  // Admin & Staff Management
  listStaff: (department?: string) => {
    const q = department && department.toLowerCase() !== 'all' ? `?department=${department}` : '';
    return request<User[]>(`/admin/staff${q}`);
  },
  createStaff: (staffData: any) => request<User>('/admin/staff', {
    method: 'POST',
    body: JSON.stringify(staffData),
  }),
  updateStaff: (userId: number, staffData: any) => request<User>(`/admin/staff/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(staffData),
  }),
  listStudents: (search?: string) => {
    const q = search && search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    return request<User[]>(`/admin/students${q}`);
  },
  createStudent: (studentData: {
    student_id_number: string;
    first_name: string;
    last_name: string;
    age?: number;
    grade_section: string;
    department: 'K12_BasicEd' | 'College_OSA';
    campus_code?: string;
  }) => request<User>('/admin/students', {
    method: 'POST',
    body: JSON.stringify(studentData),
  }),
  importStudentsCsv: (csvText: string) => request<{
    imported_count: number;
    skipped_count: number;
    imported_ids: string[];
    skipped: Array<{ row: number; student_id_number: string; reason: string }>;
  }>('/admin/students/import-csv', {
    method: 'POST',
    body: JSON.stringify({ csv_text: csvText }),
  }),
  resetStudentPassword: (userId: number) => request<User>(`/admin/students/${userId}/reset-password`, {
    method: 'POST',
  }),
  getAuditLogs: (module?: string, limit = 50) => {
    const q = module && module.toLowerCase() !== 'all' ? `?module=${module}&limit=${limit}` : `?limit=${limit}`;
    return request<AuditLog[]>(`/admin/audit-logs${q}`);
  },

  // Module 6.6: Institutional System Settings
  getSystemSettings: () => request<any>('/admin/settings'),
  updateSystemSettings: (settings: any) => request<any>('/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  }),
};

