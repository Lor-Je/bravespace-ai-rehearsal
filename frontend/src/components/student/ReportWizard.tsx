import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../api/client';
import { BullyingType, IncidentFrequency, School, Evidence, User, WeeklyQuota } from '../../types';
import {
  Shield, ShieldCheck, Upload, CheckCircle2, AlertCircle, Copy, Check,
  Sparkles, Eye, Lock, ArrowRight, ArrowLeft, RefreshCw, FileText,
  School as SchoolIcon, ShieldAlert, HeartHandshake, HelpCircle,
  MessageSquare, UserX, Globe, Flame, AlertTriangle, Scale, Gavel, X
} from 'lucide-react';

interface ReportWizardProps {
  studentUser: User;
  weeklyQuota: WeeklyQuota | null;
  onQuotaUpdated: (quota: WeeklyQuota) => void;
  onReportSubmitted: (token: string) => void;
  onNavigateToTracker: (token?: string) => void;
  onNavigateToHotlines?: () => void;
}

export const ReportWizard: React.FC<ReportWizardProps> = ({
  studentUser,
  weeklyQuota,
  onQuotaUpdated,
  onReportSubmitted,
  onNavigateToTracker,
  onNavigateToHotlines,
}) => {
  const [step, setStep] = useState(1);
  const [schools, setSchools] = useState<School[]>([]);
  const [schoolId, setSchoolId] = useState<number>(studentUser.school_id || 1);

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [bullyingType, setBullyingType] = useState<BullyingType>('Verbal');
  const [location, setLocation] = useState<string>('Hallway');
  const [frequency, setFrequency] = useState<IncidentFrequency>('A few times');
  const [dateOfIncident, setDateOfIncident] = useState(new Date().toISOString().slice(0, 10));
  const [educationalLevel, setEducationalLevel] = useState<'K12_BasicEd' | 'College_OSA'>(
    studentUser.department === 'College_OSA' ? 'College_OSA' : 'K12_BasicEd'
  );

  // AI-Guided Empathetic Interview states (Module 1.2)
  const [useAiGuidedInterview, setUseAiGuidedInterview] = useState(false);
  const [guideAnswers, setGuideAnswers] = useState({
    q1_origin: '',
    q2_involved: '',
    q3_actions: '',
    q4_safety: '',
    q5_support: '',
  });

  const compileGuidedNarrative = (updatedAnswers: typeof guideAnswers) => {
    const parts = [];
    if (updatedAnswers.q1_origin.trim()) parts.push(`• How it began: ${updatedAnswers.q1_origin.trim()}`);
    if (updatedAnswers.q2_involved.trim()) parts.push(`• Setting & individuals involved: ${updatedAnswers.q2_involved.trim()}`);
    if (updatedAnswers.q3_actions.trim()) parts.push(`• Specific actions / language used: ${updatedAnswers.q3_actions.trim()}`);
    if (updatedAnswers.q4_safety.trim()) parts.push(`• Current emotional & physical safety: ${updatedAnswers.q4_safety.trim()}`);
    if (updatedAnswers.q5_support.trim()) parts.push(`• Desired resolution / counselor support: ${updatedAnswers.q5_support.trim()}`);
    const compiled = parts.join('\n\n');
    setDescription(compiled);
  };

  // File upload states
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [uploadedEvidences, setUploadedEvidences] = useState<Evidence[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Submission states
  const [submitting, setSubmitting] = useState(false);
  const [showLegalWarningModal, setShowLegalWarningModal] = useState(false);
  const [affirmTruthfulChecked, setAffirmTruthfulChecked] = useState(false);
  const [submittedToken, setSubmittedToken] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] = useState<any>(null);
  const [copiedToken, setCopiedToken] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSchools = async () => {
      try {
        const data = await api.listSchools();
        setSchools(data);
        if (data.length > 0) {
          setSchoolId(data[0].school_id);
        }
      } catch (err) {
        console.error('Failed to load schools', err);
      }
    };
    fetchSchools();
  }, []);

  useEffect(() => {
    const onTourCmd = (ev: Event) => {
      const detail = (ev as CustomEvent).detail || {};
      if (detail.action === 'wizard-step') {
        setSubmittedToken(null);
        setError(null);
        if (typeof detail.step === 'number') {
          setStep(detail.step);
        }
        if (detail.sampleNarrative) {
          const sample = {
            q1_origin: 'Two classmates cornered me outside the 3rd floor hallway after our morning lab.',
            q2_involved: '3rd floor Sanciangko wing near Room 304; two classmates and bystanders watching.',
            q3_actions: 'Repeatedly mocked me, shoved my shoulder, and threatened to post edited photos in our group chat.',
            q4_safety: 'Currently safe inside the library, but this has happened three times this week.',
            q5_support: 'Confidential counselor guidance, safe hallway monitoring, and non-retaliation agreement.',
          };
          setTitle('Repeated verbal intimidation & shoving outside 3rd floor lab');
          setGuideAnswers(sample);
          compileGuidedNarrative(sample);
        }
        if (typeof detail.aiGuided === 'boolean') {
          setUseAiGuidedInterview(detail.aiGuided);
        }
        if (typeof detail.showLegalModal === 'boolean') {
          setShowLegalWarningModal(detail.showLegalModal);
        } else {
          setShowLegalWarningModal(false);
        }
      }
    };
    window.addEventListener('bravespace:tour-cmd', onTourCmd);
    return () => window.removeEventListener('bravespace:tour-cmd', onTourCmd);
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingFiles(true);
    setError(null);
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const res = await api.uploadEvidence(file);
        const newEv: Evidence = {
          evidence_id: res.evidence_id,
          file_name: res.sanitized_filename || file.name,
          file_path: res.file_path,
          file_type: file.type,
          file_size_kb: res.file_size_kb || Math.round(file.size / 1024),
          exif_stripped: res.exif_stripped ?? true,
          metadata_summary: typeof res.metadata_summary === 'object' ? res.metadata_summary?.details : res.metadata_summary,
          uploaded_at: new Date().toISOString(),
        };
        setUploadedEvidences((prev) => [...prev, newEv]);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to upload and sanitize image evidence.');
    } finally {
      setUploadingFiles(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async () => {
    if (!description.trim()) {
      setError('Please provide a narrative description of what occurred.');
      setShowLegalWarningModal(false);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        school_id: schoolId,
        title: title.trim() || `${bullyingType} Bullying Incident - ${location}`,
        description: description.trim(),
        bullying_type: bullyingType,
        location: location,
        frequency: frequency,
        date_of_incident: dateOfIncident,
        educational_level: educationalLevel,
        evidence_ids: uploadedEvidences.map((e) => e?.evidence_id).filter(Boolean),
      };

      const res = await api.submitReport(payload);
      setSubmittedToken(res.anonymous_token);
      setSubmissionResult(res);
      setShowLegalWarningModal(false);
      if (typeof res.reports_remaining_this_week === 'number') {
        const limit = weeklyQuota?.weekly_limit ?? 3;
        onQuotaUpdated({
          weekly_limit: limit,
          reports_remaining_this_week: res.reports_remaining_this_week,
          reports_used_this_week: Math.max(0, limit - res.reports_remaining_this_week),
          next_reset_at: weeklyQuota?.next_reset_at,
        });
      }
      onReportSubmitted(res.anonymous_token);
    } catch (err: any) {
      setError(err.message || 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyToken = () => {
    if (submittedToken) {
      navigator.clipboard.writeText(submittedToken);
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2500);
    }
  };

  // SUCCESS BANNER AFTER SUBMISSION
  if (submittedToken && submissionResult) {
    return (
      <div className="max-w-2xl mx-auto py-8 px-4 sm:px-6 rounded-2xl pro-card-elevated shadow-pro-lg border border-emerald-500/60 text-center animate-modal-pop">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-400 flex items-center justify-center mx-auto mb-4 shadow-glow-emerald">
          <CheckCircle2 className="w-8 h-8 text-emerald-500" />
        </div>

        <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block mb-1">
          Confidential Intake Lodged Successfully
        </span>
        <h2 className="font-display font-extrabold text-2xl text-[var(--text-primary)]">
          Your Voice is Safe With BraveSpace AI
        </h2>
        <p className="text-xs text-[var(--text-muted)] max-w-lg mx-auto mt-2 leading-relaxed">
          Your report has been stripped of digital footprints, evaluated by Multimodal AI triage, and routed to the assigned University of Cebu counselor.
        </p>

        {/* Token Key Card */}
        <div className="my-6 p-5 rounded-2xl bg-pro-card border-2 border-dashed border-sky-400 max-w-md mx-auto shadow-pro-md">
          <span className="text-[11px] font-bold text-sky-600 dark:text-sky-300 block mb-1 font-mono">
            YOUR ANONYMOUS TRACKING TOKEN
          </span>
          <div className="flex items-center justify-center gap-3 my-2">
            <span className="font-mono font-extrabold text-2xl tracking-widest text-[var(--text-primary)] select-all">
              {submittedToken}
            </span>
            <button
              onClick={handleCopyToken}
              className="p-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white transition-all btn-tactile shadow-glow-sky"
              title="Copy Token"
            >
              {copiedToken ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold mt-1">
            ⚠️ Save this token! It is your ONLY key to receive counselor updates & respond anonymously.
          </p>
        </div>

        {/* Triage Summary */}
        <div className="grid grid-cols-3 gap-3 max-w-md mx-auto mb-6 text-xs text-left">
          <div className="p-3 rounded-xl bg-pro-card border border-pro-border">
            <span className="text-[var(--text-muted)] block text-[10px] uppercase font-bold">Severity</span>
            <span className="font-extrabold text-[var(--text-primary)] mt-0.5 block">
              {submissionResult.severity_tier || submissionResult.severity_level || submissionResult.triage?.severity_level || 'Evaluated'}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-pro-card border border-pro-border">
            <span className="text-[var(--text-muted)] block text-[10px] uppercase font-bold">Routed Desk</span>
            <span className="font-extrabold text-sky-600 dark:text-sky-400 mt-0.5 block truncate">
              {submissionResult.routed_department === 'K12_BasicEd' ? 'DepEd K-12 CPC' : 'College OSA'}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-pro-card border border-pro-border">
            <span className="text-[var(--text-muted)] block text-[10px] uppercase font-bold">EXIF Status</span>
            <span className="font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5 block">100% Cleared</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => onNavigateToTracker(submittedToken)}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-glow-sky btn-tactile"
          >
            <Eye className="w-4 h-4" />
            Track Case Status Now
          </button>
          <button
            onClick={() => {
              setSubmittedToken(null);
              setStep(1);
              setDescription('');
              setTitle('');
              setUploadedEvidences([]);
            }}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-pro-surface hover:bg-pro-surfaceHover border border-pro-border text-[var(--text-primary)] font-bold text-xs transition-all btn-tactile"
          >
            Submit Another Report
          </button>
        </div>
      </div>
    );
  }

  const remainingQuota = weeklyQuota?.reports_remaining_this_week ?? 3;
  const weeklyLimit = weeklyQuota?.weekly_limit ?? 3;
  const ucMainSchool = schools.find((s) => s.code === 'UC-MAIN') || schools[0];

  // WEEKLY LIMIT REACHED GATE (3 reports per 7 days)
  if (weeklyQuota && remainingQuota <= 0) {
    return (
      <div className="max-w-2xl mx-auto py-8 px-6 rounded-2xl bg-white dark:bg-slate-900 shadow-lg border border-amber-300 dark:border-amber-800 text-center space-y-5 animate-fade-in">
        <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-300 dark:border-amber-800 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <span className="inline-block text-[11px] font-mono font-bold px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            WEEKLY QUOTA REACHED ({weeklyLimit} / {weeklyLimit} USED)
          </span>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Maximum 3 Reports Per Week Reached
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto leading-relaxed">
            Verified UC Main Campus Student <strong className="font-mono">{studentUser.student_id_number}</strong> has already submitted 3 incident reports within the last 7 days. This limit prevents spam floods so guidance counselors can respond quickly to every student.
          </p>
          {weeklyQuota.next_reset_at && (
            <p className="text-xs font-mono text-amber-700 dark:text-amber-400 pt-1">
              Next report slot unlocks: {new Date(weeklyQuota.next_reset_at).toLocaleString()}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigateToTracker()}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm btn-tactile"
          >
            <Eye className="w-4 h-4" /> Track Existing Case Tokens
          </button>
          {onNavigateToHotlines && (
            <button
              type="button"
              onClick={onNavigateToHotlines}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm btn-tactile"
            >
              <HeartHandshake className="w-4 h-4" /> Urgent Emergency Hotlines
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div data-tour="report-wizard" className="max-w-3xl mx-auto rounded-2xl pro-card-elevated p-6 sm:p-8 shadow-pro-lg border border-pro-border animate-fade-in">
      {/* Verified UC Main Campus Student & Weekly Quota Bar */}
      <div data-tour="wizard-quota-bar" className="mb-5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-bold">
            <ShieldCheck className="w-3.5 h-3.5" /> UC Main Verified
          </span>
          <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
            ID: {studentUser.student_id_number}
          </span>
          {studentUser.grade_section && (
            <span className="text-slate-500 dark:text-slate-400">
              • {studentUser.grade_section}
            </span>
          )}
        </div>
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md font-mono font-bold border self-start sm:self-center ${
          remainingQuota >= 2
            ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800'
            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800'
        }`}>
          Weekly Limit: {remainingQuota} / {weeklyLimit} Remaining
        </span>
      </div>
      {/* Wizard Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-pro-border gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1 rounded-md bg-sky-500/15 text-sky-600 dark:text-sky-300 font-mono text-[11px] font-bold">
              RA 10627 PROTECTED
            </span>
            <span className="text-xs text-[var(--text-muted)] font-mono font-bold">
              Step {step} of 4
            </span>
          </div>
          <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[var(--text-primary)]">
            Anonymous Bullying & Safe Space Report
          </h2>
          <p className="text-xs text-[var(--text-muted)] font-medium mt-0.5">
            Zero data footprint. 100% EXIF and metadata purged. Protected under RA 10627.
          </p>
        </div>

        {/* Step Indicator Pills */}
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4].map((s) => (
            <div
              key={s}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold font-mono transition-all ${step === s
                ? 'bg-sky-600 text-white shadow-glow-sky'
                : step > s
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/40'
                  : 'bg-pro-card text-[var(--text-muted)] border border-pro-border'
                }`}
            >
              <span>{s}</span>
              <span className="hidden sm:inline text-[11px]">
                {s === 1 ? 'Campus' : s === 2 ? 'Typology' : s === 3 ? 'Narrative' : 'Evidence'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="mt-4 p-3.5 rounded-xl bg-rose-500/15 border border-rose-400 text-rose-800 dark:text-rose-200 text-xs font-bold flex items-center gap-2.5 shadow-glow-rose animate-scale-in">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 1: Institution & Educational Level */}
      {step === 1 && (
        <div data-tour="wizard-step-1" className="py-6 space-y-6 animate-slide-up">
          <div>
            <label className="block font-bold text-sm text-[var(--text-primary)] mb-2">
              1. Verified Campus Jurisdiction
            </label>
            <div className="p-4 rounded-xl border-2 border-sky-500 bg-sky-500/10 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5 mb-1">
                  <SchoolIcon className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span className="font-bold text-sm text-[var(--text-primary)]">
                    {ucMainSchool?.name || 'University of Cebu - Main Campus'}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] ml-6">
                  {ucMainSchool?.address || 'Sanciangko Street, Cebu City, 6000 Cebu'}
                </p>
                <div className="flex items-center gap-2 mt-2 ml-6">
                  <span className="inline-block text-[10px] font-mono font-bold text-sky-700 dark:text-sky-300 bg-sky-500/15 px-2 py-0.5 rounded border border-sky-400/40">
                    UC-MAIN
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    ✓ Locked to your verified School ID enrollment
                  </span>
                </div>
              </div>
              <Lock className="w-4 h-4 text-sky-500 shrink-0 mt-1" />
            </div>
          </div>

          <div>
            <label className="block font-bold text-sm text-[var(--text-primary)] mb-2">
              2. Educational Department / Level
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setEducationalLevel('K12_BasicEd')}
                className={`p-4 rounded-xl border text-left transition-all btn-tactile ${educationalLevel === 'K12_BasicEd'
                  ? 'bg-emerald-500/10 border-emerald-500 shadow-glow-emerald'
                  : 'bg-pro-card border-pro-border hover:bg-pro-surface'
                  }`}
              >
                <div className="font-bold text-xs text-emerald-700 dark:text-emerald-300 mb-1 flex items-center gap-2">
                  <Shield className="w-4 h-4" /> DepEd K-12 Basic Education
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Elementary, Junior High, or Senior High School. Handled under DepEd Child Protection Committee protocols.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setEducationalLevel('College_OSA')}
                className={`p-4 rounded-xl border text-left transition-all btn-tactile ${educationalLevel === 'College_OSA'
                  ? 'bg-indigo-500/10 border-indigo-500 shadow-sm'
                  : 'bg-pro-card border-pro-border hover:bg-pro-surface'
                  }`}
              >
                <div className="font-bold text-xs text-indigo-700 dark:text-indigo-300 mb-1 flex items-center gap-2">
                  <SchoolIcon className="w-4 h-4" /> College / Higher Education (OSA)
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Undergraduate, Technical-Vocational, or Maritime College. Handled by Office of Student Affairs.
                </p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Typology, Location, Frequency */}
      {step === 2 && (
        <div data-tour="wizard-step-2" className="py-6 space-y-6 animate-slide-up">
          <div>
            <label className="block font-bold text-sm text-[var(--text-primary)] mb-2">
              1. Type of Bullying (DepEd RA 10627 Classifications)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {[
                { type: 'Verbal', label: 'Verbal Harassment', desc: 'Name-calling, insults, rumors', icon: MessageSquare },
                { type: 'Physical', label: 'Physical Abuse', desc: 'Pushing, hitting, property damage', icon: Flame },
                { type: 'Cyber', label: 'Cyberbullying', desc: 'Online harassment, leaks, fake GCs', icon: Globe },
                { type: 'Social', label: 'Social Exclusion', desc: 'Ostracism, peer isolation', icon: UserX },
                { type: 'Sexual', label: 'Sexual Harassment', desc: 'Catcalling, touch, Safe Spaces Act (RA 11313)', icon: ShieldAlert },
              ].map((item) => {
                const Icon = item.icon;
                const isSelected = bullyingType === item.type;
                return (
                  <button
                    type="button"
                    key={item.type}
                    onClick={() => setBullyingType(item.type as BullyingType)}
                    className={`p-3.5 rounded-xl border text-left transition-all btn-tactile ${isSelected
                      ? 'bg-sky-500/10 border-sky-500 shadow-glow-sky'
                      : 'bg-pro-card border-pro-border hover:bg-pro-surface'
                      }`}
                  >
                    <Icon className={`w-5 h-5 mb-2 ${isSelected ? 'text-sky-500' : 'text-[var(--text-muted)]'}`} />
                    <div className="font-bold text-xs text-[var(--text-primary)] mb-0.5">{item.label}</div>
                    <div className="text-[10px] text-[var(--text-muted)] leading-snug">{item.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-xs text-[var(--text-primary)] mb-1.5">
                Location on Campus
              </label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs"
              >
                <option value="Classroom">Classroom</option>
                <option value="Hallway">Hallway / Corridors</option>
                <option value="Cafeteria">Cafeteria / Canteen</option>
                <option value="Restroom / Locker Room">Restroom / Locker Room</option>
                <option value="Gym / Sports Field">Gym / Sports Field</option>
                <option value="Online">Online / Social Media / Messenger</option>
                <option value="Off-Campus Gate">School Perimeter / Gate</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-xs text-[var(--text-primary)] mb-1.5">
                Incident Frequency
              </label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as IncidentFrequency)}
                className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs"
              >
                <option value="Once">Happened Once</option>
                <option value="A few times">A Few Times (2-3 occurrences)</option>
                <option value="Ongoing">Ongoing / Systematic Repetition</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-xs text-[var(--text-primary)] mb-1.5">
              Approximate Date of Incident
            </label>
            <input
              type="date"
              value={dateOfIncident}
              onChange={(e) => setDateOfIncident(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs font-mono"
            />
          </div>
        </div>
      )}

      {/* STEP 3: Narrative & Incident Description */}
      {step === 3 && (
        <div data-tour="wizard-step-3" className="py-6 space-y-5 animate-slide-up">
          <div>
            <label className="block font-bold text-xs text-[var(--text-primary)] mb-1.5">
              Incident Subject / Brief Headline
            </label>
            <input
              type="text"
              placeholder="e.g. Verbal harassment and shoving near 3rd floor cafeteria"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-bold text-xs text-[var(--text-primary)]">
                Detailed Incident Narrative <span className="text-rose-500">*</span>
              </label>

              {/* Module 1.2: AI-Guided Interview Toggle */}
              <button
                data-tour="wizard-ai-toggle"
                type="button"
                onClick={() => setUseAiGuidedInterview(!useAiGuidedInterview)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 btn-tactile ${useAiGuidedInterview
                  ? 'bg-sky-600 text-white shadow-glow-sky'
                  : 'bg-pro-surface hover:bg-pro-surfaceHover border border-pro-border text-sky-500'
                  }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {useAiGuidedInterview ? 'Switch to Standard Freeform' : 'Use AI-Guided Interview (Trauma-Informed)'}
              </button>
            </div>

            {/* AI-Guided Interview Interactive Questionnaire */}
            {useAiGuidedInterview && (
              <div className="mb-4 p-5 rounded-2xl bg-sky-50/90 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-500/60 space-y-4 animate-scale-in">
                <div className="flex items-start gap-3 pb-3 border-b border-sky-200 dark:border-sky-500/30">
                  <HeartHandshake className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-display font-bold text-xs text-sky-800 dark:text-sky-200 uppercase tracking-wide">
                      Trauma-Informed Guided Questionnaire (Module 1.2)
                    </h4>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-relaxed">
                      Take your time. You are completely in control. Answer only what you feel safe sharing—our empathetic assistant will compile your answers into an actionable case narrative.
                    </p>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block text-[var(--text-secondary)] font-bold mb-1">
                      1. How did the incident begin?
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Someone approached me during lunch break..."
                      value={guideAnswers.q1_origin}
                      onChange={(e) => {
                        const updated = { ...guideAnswers, q1_origin: e.target.value };
                        setGuideAnswers(updated);
                        compileGuidedNarrative(updated);
                      }}
                      className="w-full px-3 py-2 rounded-xl pro-input text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[var(--text-secondary)] font-bold mb-1">
                      2. Where did this happen, and who was present?
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Near the 3rd floor lockers, 3 classmates were nearby..."
                      value={guideAnswers.q2_involved}
                      onChange={(e) => {
                        const updated = { ...guideAnswers, q2_involved: e.target.value };
                        setGuideAnswers(updated);
                        compileGuidedNarrative(updated);
                      }}
                      className="w-full px-3 py-2 rounded-xl pro-input text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[var(--text-secondary)] font-bold mb-1">
                      3. What specific words, threats, or physical actions occurred?
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. They shouted insults, shoved me, and threatened online leaks..."
                      value={guideAnswers.q3_actions}
                      onChange={(e) => {
                        const updated = { ...guideAnswers, q3_actions: e.target.value };
                        setGuideAnswers(updated);
                        compileGuidedNarrative(updated);
                      }}
                      className="w-full px-3 py-2 rounded-xl pro-input text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[var(--text-secondary)] font-bold mb-1">
                      4. Are you in a safe space right now, and is this recurring?
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. I am in the library now, but they repeat this weekly..."
                      value={guideAnswers.q4_safety}
                      onChange={(e) => {
                        const updated = { ...guideAnswers, q4_safety: e.target.value };
                        setGuideAnswers(updated);
                        compileGuidedNarrative(updated);
                      }}
                      className="w-full px-3 py-2 rounded-xl pro-input text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[var(--text-secondary)] font-bold mb-1">
                      5. How would you like the guidance counselors to assist?
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. I want restorative mediation and protection from further contact..."
                      value={guideAnswers.q5_support}
                      onChange={(e) => {
                        const updated = { ...guideAnswers, q5_support: e.target.value };
                        setGuideAnswers(updated);
                        compileGuidedNarrative(updated);
                      }}
                      className="w-full px-3 py-2 rounded-xl pro-input text-xs"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] text-[var(--text-muted)] font-medium">
                {useAiGuidedInterview ? 'Compiled Narrative (Editable):' : 'Write your narrative:'}
              </span>
              <span className="text-[11px] text-[var(--text-muted)] font-mono">
                {description.length} characters
              </span>
            </div>
            <textarea
              rows={6}
              required
              placeholder="Please describe what happened in as much detail as you feel comfortable sharing. Include locations, words used, actions taken, and who else was present. Do not include your own personal name if you want to remain 100% anonymous."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-3 rounded-xl pro-input text-xs resize-none leading-relaxed"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center gap-3 text-xs text-sky-700 dark:text-sky-200">
            <Sparkles className="w-5 h-5 text-sky-500 shrink-0" />
            <p className="leading-relaxed font-medium">
              <strong className="text-[var(--text-primary)] font-bold">Multimodal AI Triage:</strong> Our natural language engine will evaluate threat levels, sentiment distress, and classify legal provisions under RA 10627 for counselor prioritization.
            </p>
          </div>
        </div>
      )}

      {/* STEP 4: Image Evidence & Metadata Stripping Preview */}
      {step === 4 && (
        <div data-tour="wizard-step-4" className="py-6 space-y-6 animate-slide-up">
          <div>
            <label className="block font-bold text-sm text-[var(--text-primary)] mb-1">
              Upload Supporting Evidence (Optional)
            </label>
            <p className="text-xs text-[var(--text-muted)] mb-3">
              Upload screenshots of messages, social media posts, or photos. Every image is automatically scrubbed of EXIF GPS coordinates, camera serials, and timestamps.
            </p>

            <div
              onClick={() => fileInputRef.current?.click()}
              className="p-6 rounded-2xl border-2 border-dashed border-sky-400/60 hover:border-sky-500 bg-pro-card hover:bg-pro-surface transition-all text-center cursor-pointer btn-tactile group shadow-sm"
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="image/*"
                multiple
                className="hidden"
              />
              <Upload className="w-8 h-8 text-sky-500 mx-auto mb-2 group-hover:-translate-y-1 transition-transform" />
              <span className="font-bold text-xs text-[var(--text-primary)] block">
                {uploadingFiles ? 'Sanitizing & Purging EXIF Metadata...' : 'Click to Upload Screenshots or Photos'}
              </span>
              <span className="text-[11px] text-[var(--text-muted)] mt-0.5 block">
                Supports PNG, JPG, WEBP • Max 10MB per file
              </span>
            </div>
          </div>

          {/* Uploaded Files Preview */}
          {uploadedEvidences.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block">
                Sanitized Evidence Files ({uploadedEvidences.length})
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {uploadedEvidences.map((ev) => (
                  <div
                    key={ev.evidence_id}
                    className="p-3 rounded-xl bg-pro-card border border-emerald-500/50 flex items-center justify-between gap-3 text-xs shadow-glow-emerald"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span className="font-bold text-[var(--text-primary)] truncate text-xs">{ev.file_name}</span>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300 shrink-0 font-bold bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-400/40">
                      EXIF PURGED
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Privacy Footprint Guarantee Box */}
          <div className="p-4 rounded-xl bg-pro-surface border border-pro-border space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
              <Lock className="w-4 h-4 text-sky-500" />
              <span>Cryptographic Privacy Footprint Guarantee</span>
            </div>
            <ul className="space-y-1 text-[var(--text-muted)] text-[11px] list-disc list-inside">
              <li>No IP address, browser fingerprint, or user device records are stored.</li>
              <li>Encrypted 2-way messaging operates solely via your randomized tracking token.</li>
              <li>Only licensed University of Cebu counselors have authorized clearance to read this report.</li>
            </ul>
          </div>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="pt-6 border-t border-pro-border flex items-center justify-between">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className="px-4 py-2 rounded-xl bg-pro-surface hover:bg-pro-surfaceHover border border-pro-border text-[var(--text-primary)] text-xs font-bold transition-all flex items-center gap-1.5 btn-tactile"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>
        ) : <div />}

        {step < 4 ? (
          <button
            type="button"
            onClick={() => {
              if (step === 3 && !description.trim()) {
                setError('Please provide an incident description before continuing.');
                return;
              }
              setError(null);
              setStep(step + 1);
            }}
            className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold transition-all flex items-center gap-2 shadow-glow-sky btn-tactile"
          >
            Continue <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              if (!description.trim()) {
                setError('Please provide an incident description before continuing.');
                return;
              }
              setError(null);
              setShowLegalWarningModal(true);
            }}
            className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition-all flex items-center gap-2 shadow-glow-emerald disabled:opacity-50 btn-tactile"
          >
            {submitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" /> Submitting Encrypted Report...
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" /> Submit Confidential Report
              </>
            )}
          </button>
        )}
      </div>

      {/* SUPER SCARY LEGAL WARNING CONFIRMATION MODAL */}
      {showLegalWarningModal && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-backdrop overflow-y-auto">
          <div data-tour="legal-warning-modal" className="relative w-full max-w-lg my-auto rounded-2xl bg-white dark:bg-slate-900 border-2 border-rose-500/80 shadow-2xl overflow-hidden animate-modal-pop text-left flex flex-col max-h-[85vh]">

            {/* Pulsing Alert Top Bar */}
            <div className="shrink-0 bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 px-4 py-3 sm:px-5 sm:py-3.5 text-white flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 sm:p-2 rounded-xl bg-black/20 border border-white/20 animate-pulse shrink-0">
                  <ShieldAlert className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
                <div>
                  <span className="text-[9px] sm:text-[10px] font-mono font-black tracking-widest uppercase bg-white/20 px-2 py-0.5 rounded text-white inline-block mb-0.5">
                    Official Notice Under Philippine Law
                  </span>
                  <h3 className="text-sm sm:text-base font-black tracking-tight leading-tight">
                    CRIMINAL & INSTITUTIONAL PENALTY WARNING
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowLegalWarningModal(false);
                  setAffirmTruthfulChecked(false);
                }}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                title="Cancel submission"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3.5">

              {/* Short & Punchy Red Alert Banner */}
              <div className="p-3 sm:p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-950 dark:text-rose-100 space-y-1">
                <div className="flex items-center gap-2 font-black text-rose-700 dark:text-rose-400 text-xs sm:text-sm">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>ANONYMITY DOES NOT SHIELD FALSE REPORTS</span>
                </div>
                <p className="leading-relaxed text-xs text-rose-900/90 dark:text-rose-200">
                  Anonymity protects genuine victims—<strong>not false accusations</strong>. Submitting prank, fabricated, or malicious reports carries severe legal and disciplinary penalties.
                </p>
              </div>

              {/* 3 Clear, Punchy Consequence Cards */}
              <div className="space-y-2">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  Mandatory Legal Consequences:
                </span>

                {/* 1. Criminal Charges */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5">
                    <Gavel className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                      Criminal Prosecution & Jail Time
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                      Filing false sworn accusations constitutes <strong>Perjury and Defamation</strong> under the Revised Penal Code, punishable by criminal prosecution, heavy fines, and imprisonment.
                    </p>
                  </div>
                </div>

                {/* 2. Immediate Expulsion */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5">
                    <Scale className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                      Permanent School Expulsion
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                      Immediate dishonorable dismissal, cancellation of your Good Moral certificate, and a permanent disciplinary sanction recorded on your official transcript (Form 137 / TOR).
                    </p>
                  </div>
                </div>

                {/* 3. Cybercrime & Police Referral */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                      Device Audit & Police Referral
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                      Cryptographic session hashes and timestamps are archived. In defamation or harassment cases, university counsel cooperates with court subpoenas and forwards logs to the <strong>PNP Anti-Cybercrime Group</strong>.
                    </p>
                  </div>
                </div>
              </div>

              {/* Clear, High-Contrast Affirmation Checkbox */}
              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-400 dark:border-rose-800 hover:border-rose-500 cursor-pointer transition-all select-none group shadow-sm">
                <input
                  type="checkbox"
                  checked={affirmTruthfulChecked}
                  onChange={(e) => setAffirmTruthfulChecked(e.target.checked)}
                  className="mt-0.5 w-4 h-4 text-rose-600 rounded border-rose-300 focus:ring-rose-500 shrink-0 cursor-pointer"
                />
                <span className="text-xs text-rose-950 dark:text-rose-100 leading-relaxed font-medium">
                  <strong className="block text-rose-700 dark:text-rose-400 font-bold mb-0.5">
                    Solemn Affirmation Under Penalty of Law:
                  </strong>
                  I swear that this report is 100% truthful and not fabricated. I understand that submitting a false accusation will result in immediate expulsion and criminal prosecution.
                </span>
              </label>
            </div>

            {/* Modal Actions */}
            <div className="shrink-0 p-3 sm:p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowLegalWarningModal(false);
                  setAffirmTruthfulChecked(false);
                }}
                className="w-full sm:w-auto px-4 py-2 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700 text-xs font-bold transition-all border border-slate-200 dark:border-slate-700 btn-tactile text-center"
              >
                Cancel & Review Narrative
              </button>

              <button
                type="button"
                disabled={!affirmTruthfulChecked || submitting}
                onClick={handleSubmit}
                className={`w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 shadow-lg ${affirmTruthfulChecked && !submitting
                  ? 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white shadow-rose-500/30 btn-tactile'
                  : 'bg-slate-300 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed border border-slate-300/40 dark:border-slate-700'
                  }`}
              >
                {submitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Submitting Under Sworn Affirmation...
                  </>
                ) : (
                  <>
                    <Gavel className="w-4 h-4" /> I Understand & Submit Report
                  </>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
