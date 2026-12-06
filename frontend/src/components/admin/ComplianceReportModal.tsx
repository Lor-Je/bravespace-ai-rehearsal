import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../api/client';
import { ComplianceHistoryItem } from '../../types';
import {
  FileText, Download, CheckCircle2, RefreshCw,
  School, ShieldCheck, X, Eye, Check
} from 'lucide-react';
import { ComplianceReportPreviewModal } from '../common/ComplianceReportPreviewModal';

interface ComplianceReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ComplianceReportModal: React.FC<ComplianceReportModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [reportType, setReportType] = useState<'DEPED_RA10627' | 'COLLEGE_OSA'>('DEPED_RA10627');
  const [reportPeriod, setReportPeriod] = useState<string>('SY 2025-2026 Quarter 1');
  const [schoolId, setSchoolId] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [generatedPdf, setGeneratedPdf] = useState<any>(null);
  const [schools, setSchools] = useState<any[]>([]);
  const [history, setHistory] = useState<ComplianceHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [previewCaseId, setPreviewCaseId] = useState<number | null>(null);

  const fetchSchools = async () => {
    try {
      const data = await api.listSchools();
      setSchools(data);
      if (data.length > 0) setSchoolId(data[0].school_id);
    } catch {}
  };

  const fetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const data = await api.listComplianceHistory();
      setHistory(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchSchools();
      fetchHistory();
    }
  }, [isOpen]);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await api.generateCompliancePDF({
        school_id: schoolId,
        report_type: reportType,
        report_period: reportPeriod,
      });
      setGeneratedPdf(res);
      fetchHistory();
    } catch (err: any) {
      alert(err.message || 'Failed to generate PDF compliance report.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-slate-950/60 backdrop-blur-lg animate-backdrop overflow-y-auto">
      <div data-tour="compliance-modal" className="relative w-full max-w-2xl my-auto rounded-3xl liquid-glass shadow-[0_32px_90px_-16px_rgba(15,23,42,0.45)] flex flex-col max-h-[90dvh] overflow-hidden text-slate-900 dark:text-slate-100 animate-modal-pop">
        {/* Top Aurora Sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-r from-sky-400/15 via-indigo-400/10 to-emerald-400/15 blur-xl"
        />

        {/* Header */}
        <div className="relative z-10 flex items-center justify-between px-5 sm:px-6 py-4 border-b border-white/50 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white leading-tight">
                Compliance Report Generator
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Official DepEd Order No. 40 / RA 10627 & College OSA documentation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors btn-tactile"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="relative z-10 p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* Framework Picker */}
          <div className="space-y-2">
            <label className="block font-bold text-xs text-slate-800 dark:text-slate-200">
              Select Compliance Framework
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setReportType('DEPED_RA10627')}
                className={`p-4 rounded-2xl text-left transition-all btn-tactile ${
                  reportType === 'DEPED_RA10627'
                    ? 'liquid-glass border-emerald-400/60 dark:border-emerald-500/50'
                    : 'neu-card opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" /> DepEd RA 10627 PDF
                  </span>
                  {reportType === 'DEPED_RA10627' && (
                    <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  Child Protection Committee (CPC) incident report & restorative log.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setReportType('COLLEGE_OSA')}
                className={`p-4 rounded-2xl text-left transition-all btn-tactile ${
                  reportType === 'COLLEGE_OSA'
                    ? 'liquid-glass border-sky-400/60 dark:border-sky-500/50'
                    : 'neu-card opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-xs text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                    <School className="w-4 h-4" /> College OSA PDF
                  </span>
                  {reportType === 'COLLEGE_OSA' && (
                    <span className="w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  Higher Education Student Conduct & grievance summary.
                </p>
              </button>
            </div>
          </div>

          {/* Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="block font-bold text-xs text-slate-800 dark:text-slate-200">
                Reporting Period
              </label>
              <select
                value={reportPeriod}
                onChange={(e) => setReportPeriod(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/60 dark:bg-slate-900/60 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/50"
              >
                <option value="SY 2025-2026 Quarter 1">SY 2025-2026 - 1st Quarter</option>
                <option value="SY 2025-2026 Quarter 2">SY 2025-2026 - 2nd Quarter</option>
                <option value="SY 2025-2026 Semester 1">SY 2025-2026 - 1st Semester (Tertiary)</option>
                <option value="SY 2025-2026 Annual Audit">SY 2025-2026 - Annual CPC Audit</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-xs text-slate-800 dark:text-slate-200">
                Institution Campus
              </label>
              <select
                value={schoolId}
                onChange={(e) => setSchoolId(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/60 dark:bg-slate-900/60 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/50"
              >
                {schools.length > 0 ? (
                  schools.map((s) => (
                    <option key={s.school_id} value={s.school_id}>
                      {s.name}
                    </option>
                  ))
                ) : (
                  <>
                    <option value={1}>University of Cebu - Main Campus</option>
                    <option value={2}>University of Cebu - Banilad Campus</option>
                    <option value={3}>University of Cebu - LM Campus</option>
                    <option value={4}>University of Cebu - METC Campus</option>
                    <option value={5}>University of Cebu - Prieto Campus</option>
                  </>
                )}
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setPreviewCaseId(1)}
              className="w-full sm:w-auto px-4 py-2.5 rounded-2xl neu-pill text-slate-700 dark:text-slate-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5 btn-tactile"
            >
              <Eye className="w-3.5 h-3.5 text-sky-500" />
              Preview Document
            </button>

            <button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-sky-500/25 btn-tactile"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <FileText className="w-3.5 h-3.5" />
                  Generate Report PDF
                </>
              )}
            </button>
          </div>

          {/* Generated Result Notice */}
          {generatedPdf && (
            <div className="p-4 rounded-2xl liquid-glass border-emerald-400/60 flex flex-col sm:flex-row items-center justify-between gap-3 animate-fade-in text-xs">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                <div>
                  <span className="font-bold text-slate-900 dark:text-white block">
                    {generatedPdf.filename}
                  </span>
                  <span className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                    PDF ready for official review and printing.
                  </span>
                </div>
              </div>

              <a
                href={generatedPdf.download_url}
                target="_blank"
                rel="noreferrer"
                download
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-md shrink-0 btn-tactile"
              >
                <Download className="w-3.5 h-3.5" /> Download
              </a>
            </div>
          )}

          {/* Compliance History Archive */}
          <div className="pt-4 border-t border-white/40 dark:border-white/10 space-y-2.5">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Previous Generated Reports
            </h4>

            {loadingHistory ? (
              <div className="py-4 text-center text-xs text-slate-400 font-mono">Loading archive...</div>
            ) : history.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 italic">No previous compliance exports found.</p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {history.map((h) => (
                  <div
                    key={h.compliance_id}
                    className="p-3 rounded-2xl neu-card flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-slate-800 dark:text-slate-200 block truncate">{h.filename}</span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {h.report_period} • {new Date(h.generated_at).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewCaseId(1)}
                        className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-sky-600 transition-colors btn-tactile"
                        title="Preview"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <a
                        href={h.download_url}
                        download
                        className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-emerald-600 transition-colors btn-tactile"
                        title="Download"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Embedded Document Preview Sheet Modal */}
      {previewCaseId && (
        <ComplianceReportPreviewModal
          caseId={previewCaseId}
          isOpen={Boolean(previewCaseId)}
          onClose={() => setPreviewCaseId(null)}
        />
      )}
    </div>,
    document.body
  );
};
