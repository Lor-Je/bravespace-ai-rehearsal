import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { ComplianceReportPreview } from '../../types';
import {
  FileText, Download, Printer, X, ShieldCheck, Scale,
  UserCheck, HeartHandshake, FileCheck, CheckCircle2,
  AlertTriangle, RefreshCw, School, Calendar, MapPin
} from 'lucide-react';

interface ComplianceReportPreviewModalProps {
  caseId: number;
  isOpen: boolean;
  onClose: () => void;
}

export const ComplianceReportPreviewModal: React.FC<ComplianceReportPreviewModalProps> = ({
  caseId,
  isOpen,
  onClose,
}) => {
  const [preview, setPreview] = useState<ComplianceReportPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && caseId) {
      setLoading(true);
      setError(null);
      api.getCompliancePreview(caseId)
        .then(data => setPreview(data))
        .catch(err => setError(err.message || 'Failed to load compliance preview.'))
        .finally(() => setLoading(false));
    }
  }, [isOpen, caseId]);

  const handleDownloadPdf = async () => {
    if (!preview) return;
    setDownloading(true);
    try {
      const isOsa = preview.educational_level?.toLowerCase().includes('college') ||
                    preview.educational_level?.toLowerCase().includes('osa');
      const res = await api.generateCompliancePDF({
        case_id: caseId,
        school_id: 1,
        report_type: isOsa ? 'COLLEGE_OSA' : 'DEPED_RA10627',
        report_period: 'SY 2025-2026 Restorative Case Docket',
      });
      window.open(res.download_url, '_blank');
    } catch (err: any) {
      alert(err.message || 'Failed to download official PDF.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-4xl rounded-2xl bg-white dark:bg-slate-900 shadow-2xl flex flex-col max-h-[94vh] border border-slate-200 dark:border-slate-800 overflow-hidden text-slate-900 dark:text-slate-100 animate-modal-pop">
        
        {/* Modal Top Action Bar */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold text-xs text-slate-700 dark:text-slate-300">
                  {preview?.anonymous_token || `CASE #${caseId}`}
                </span>
                <span className="text-xs text-slate-400 hidden sm:inline">
                  • Official Document Preview
                </span>
              </div>
              <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                Child Protection & Restorative Justice Sheet
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              disabled={loading || !preview}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Print</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={loading || downloading || !preview}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50"
            >
              {downloading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </>
              )}
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Document Body (Clean Paper Styling) */}
        <div className="p-6 sm:p-10 overflow-y-auto flex-1 space-y-6 bg-slate-100/60 dark:bg-slate-950/80">
          {loading ? (
            <div className="py-24 text-center text-xs text-slate-400 font-mono">
              <RefreshCw className="w-6 h-6 text-sky-500 animate-spin mx-auto mb-2" />
              Compiling document preview...
            </div>
          ) : error || !preview ? (
            <div className="py-20 text-center text-xs text-rose-500 font-mono">
              <AlertTriangle className="w-6 h-6 mx-auto mb-2" />
              {error || 'Unable to load report preview.'}
            </div>
          ) : (
            <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-8 sm:p-12 shadow-sm space-y-8">
              
              {/* Header */}
              <div className="text-center pb-6 border-b border-slate-200 dark:border-slate-800 space-y-1">
                <p className="text-[10px] font-semibold tracking-widest uppercase text-slate-400">
                  Republic of the Philippines • Department of Education
                </p>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Region VII, Central Visayas • Division of Cebu City
                </p>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white pt-1">
                  {preview.school_name}
                </h2>
                <h3 className="text-xs font-semibold tracking-wide text-sky-600 dark:text-sky-400 uppercase">
                  Child Protection Committee (CPC) Incident Complaint & Restorative Sheet
                </h3>
                <p className="text-[10px] text-slate-400 pt-0.5">
                  Pursuant to DepEd Order No. 40, s. 2012 & RA 10627 Anti-Bullying Act
                </p>
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">Tracking Token</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{preview.anonymous_token}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">Date Filed</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{preview.created_at}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">Department</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {preview.educational_level === 'K12_BasicEd' ? 'DepEd K-12' : 'College OSA'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">Status</span>
                  <span className={`font-mono text-xs font-semibold px-2 py-0.5 rounded ${
                    preview.case_status === 'RESOLVED'
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                  }`}>
                    {preview.case_status}
                  </span>
                </div>
              </div>

              {/* Section 1: Whistleblower Profile */}
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2 text-xs">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  1. Complainant / Whistleblower Profile
                </span>
                {preview.is_identity_revealed ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Student Name:</span>
                      <strong className="text-slate-900 dark:text-white">{preview.revealed_name}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Grade & Section:</span>
                      <span>{preview.revealed_grade_section}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Preferred Protocol:</span>
                      <span className="font-medium text-sky-600 dark:text-sky-400">{preview.preferred_contact_method || 'Discreet Call Slip'}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-500 italic">
                    Identity protected under RA 10173. Zero identifying data stored.
                  </p>
                )}
              </div>

              {/* Section 2: Incident Narrative */}
              <div className="space-y-2 text-xs">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  2. Incident Particulars & Verified Narrative
                </span>
                <div className="grid grid-cols-3 gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Bullying Typology:</span>
                    <span className="font-semibold">{preview.bullying_type} Bullying</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Campus Zone:</span>
                    <span className="font-semibold">{preview.location}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Frequency:</span>
                    <span className="font-semibold">{preview.frequency}</span>
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {preview.description}
                </div>
              </div>

              {/* Section 3: Legal Basis & Risk Tier */}
              <div className="space-y-2 text-xs">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  3. Statutory Legal Classification & Threat Assessment
                </span>
                <div className="p-3.5 rounded-lg bg-sky-50/50 dark:bg-slate-800/40 border border-sky-100 dark:border-slate-800 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <strong className="text-sky-900 dark:text-sky-300">{preview.categorization}</strong>
                    <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                      Threat Index: {preview.threat_score}/100 ({preview.severity_level})
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed text-[11px]">
                    <strong>Legal Authority:</strong> {preview.legal_basis}. Mandates CPC jurisdiction, evidence preservation, and restorative reconciliation.
                  </p>
                </div>
              </div>

              {/* Section 4: Restorative Justice Milestones */}
              <div className="space-y-2 text-xs">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  4. Restorative Justice Milestones (DepEd Order No. 40, s. 2012)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold">Pre-Conference</span>
                      <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                        {preview.pre_conference_done ? 'CLEARED' : 'PENDING'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">Readiness: {preview.victim_readiness ?? 4}/5 • Accountability: {preview.offender_accountability ?? 4}/5</p>
                  </div>

                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold">Peace Circle</span>
                      <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                        {preview.session_outcome || 'RECORDED'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">{preview.mediation_schedule || 'Facilitated guidance circle'}</p>
                  </div>

                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold">Repair Compact</span>
                      <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                        {preview.compliance_status || 'FULFILLED'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">{preview.offender_commitments || 'Apology & restitution pact'}</p>
                  </div>
                </div>
              </div>

              {/* Section 5: Closure Summary */}
              {preview.closure_summary && (
                <div className="space-y-1.5 text-xs">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                    5. Resolution Findings
                  </span>
                  <div className="p-3.5 rounded-lg bg-emerald-50/50 dark:bg-slate-800/40 border border-emerald-100 dark:border-slate-800 text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {preview.closure_summary}
                  </div>
                </div>
              )}

              {/* Signatures */}
              <div className="pt-8 border-t border-slate-200 dark:border-slate-800 text-xs">
                <div className="grid grid-cols-2 gap-8 text-center">
                  <div className="space-y-1">
                    <div className="border-b border-slate-300 dark:border-slate-700 pb-6 font-serif italic text-slate-800 dark:text-slate-200 font-medium">
                      {preview.lead_counselor}
                    </div>
                    <strong className="block text-slate-900 dark:text-white pt-1">{preview.lead_counselor}</strong>
                    <span className="text-[11px] text-slate-400 block">Registered Guidance Counselor</span>
                  </div>

                  <div className="space-y-1">
                    <div className="border-b border-slate-300 dark:border-slate-700 pb-6 font-serif italic text-slate-800 dark:text-slate-200 font-medium">
                      {preview.school_principal}
                    </div>
                    <strong className="block text-slate-900 dark:text-white pt-1">{preview.school_principal}</strong>
                    <span className="text-[11px] text-slate-400 block">School Principal / CPC Chairperson</span>
                  </div>
                </div>
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
};