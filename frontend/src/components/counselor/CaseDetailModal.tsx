import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../api/client';
import { CaseDetail, CaseMessage } from '../../types';
import { SeverityBadge } from '../common/SeverityBadge';
import { BraveSpaceLogo } from '../common/BraveSpaceLogo';
import { PreConferenceForm } from './PreConferenceForm';
import { MediationManager } from './MediationManager';
import { AgreementTracker } from './AgreementTracker';
import { ComplianceReportPreviewModal } from '../common/ComplianceReportPreviewModal';
import {
  X, ShieldCheck, Sparkles, MessageSquare, Clock, UserCheck,
  FileCheck, AlertTriangle, Send, RefreshCw, Eye, School,
  Calendar, CheckCircle2, ChevronRight, FileText, Lock, HeartHandshake,
  Bot, ArrowRightLeft, Info, Scale, Gavel, BookOpen, CheckSquare,
  ZoomIn, Image as ImageIcon, Download, Check, ShieldAlert, Radio,
  User, Phone, MapPin, ChevronDown, ChevronUp, ExternalLink, Shield, Search
} from 'lucide-react';
import { FormattedChatMessage } from '../common/FormattedChatMessage';

interface CaseDetailModalProps {
  caseId: number;
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'overview' | 'analysis' | 'restorative' | 'chat' | 'notes' | 'close';
  initialRestorativeSubTab?: 'preconf' | 'mediation' | 'agreement';
}

const getLegalDetails = (categorization: string = '') => {
  const cat = categorization.toLowerCase();
  if (cat.includes('cyber')) {
    return {
      law: 'RA 10627 Section 2(d) • DepEd Order No. 40, s. 2012',
      title: 'Cyberbullying & Electronic Harassment',
      standard: 'Severe or repeated use of electronic expression, social media posts, group chat threats, or digital defamation causing mental intimidation or hostile learning environment.',
      mandate: 'CPC non-punitive jurisdiction; digital evidence preservation, zero-retaliation safeguards, and Behavioral Repair Agreement.',
    };
  }
  if (cat.includes('physical')) {
    return {
      law: 'RA 10627 Section 2(a) • DepEd Order No. 40, s. 2012',
      title: 'Physical Bullying & Bodily Harm',
      standard: 'Unwanted physical contact, punching, kicking, pushing, tripping, or physical intimidation resulting in bodily injury or physical fear on campus.',
      mandate: 'Immediate physical safety monitoring, parent/guardian conference, and restorative pre-conference readiness check.',
    };
  }
  if (cat.includes('gender') || cat.includes('safe spaces') || cat.includes('11313')) {
    return {
      law: 'Republic Act No. 11313 (Safe Spaces Act) • DepEd Order No. 40',
      title: 'Gender-Based Sexual Harassment (GBSH)',
      standard: 'Unwanted sexual remarks, sexist slurs, homophobic intimidation, cyberstalking, or inappropriate digital sexual advances inside educational institutions.',
      mandate: 'Mandatory CPC & CODI trauma-informed psychological first aid, anti-retaliation safeguards, and accountability measures.',
    };
  }
  if (cat.includes('social') || cat.includes('relational')) {
    return {
      law: 'RA 10627 Section 2(c) • DepEd Order No. 40, s. 2012',
      title: 'Social / Relational Bullying',
      standard: 'Intentional malicious exclusion, spreading false rumors, public humiliation, or damaging peer social standing.',
      mandate: 'Facilitated restorative peer circle, reconciliation dialogue, empathy building, and classroom social dynamics monitoring.',
    };
  }
  return {
    law: 'RA 10627 Section 2(b) • DepEd Order No. 40, s. 2012',
    title: 'Verbal Bullying & Oral Intimidation',
    standard: 'Repeated use of spoken insults, teasing, name-calling, oral threats, or verbal taunting causing mental anguish and emotional degradation.',
    mandate: 'Guidance counseling intake, voluntary pre-conference readiness check, and Behavioral Repair Contract.',
  };
};

const cleanAiReasoning = (raw?: string) => {
  if (!raw) return 'Evaluated under Philippine Anti-Bullying standards (RA 10627).';
  return raw.replace(/^\[.*?\]\s*/, '').trim();
};

export const CaseDetailModal: React.FC<CaseDetailModalProps> = ({
  caseId,
  isOpen,
  onClose,
  initialTab = 'overview',
  initialRestorativeSubTab = 'preconf',
}) => {
  const [caseData, setCaseData] = useState<CaseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Focused, calm tabs
  const [activeTab, setActiveTab] = useState<'overview' | 'analysis' | 'restorative' | 'chat' | 'notes' | 'close'>(initialTab);
  const [restorativeSubTab, setRestorativeSubTab] = useState<'preconf' | 'mediation' | 'agreement'>(initialRestorativeSubTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setRestorativeSubTab(initialRestorativeSubTab);
  }, [initialRestorativeSubTab]);

  useEffect(() => {
    const onTourCmd = (ev: Event) => {
      const detail = (ev as CustomEvent).detail || {};
      if (detail.action === 'dossier-tab') {
        if (detail.tab) setActiveTab(detail.tab);
        if (detail.subTab) setRestorativeSubTab(detail.subTab);
      }
    };
    window.addEventListener('bravespace:tour-cmd', onTourCmd);
    return () => window.removeEventListener('bravespace:tour-cmd', onTourCmd);
  }, []);
  const [showFullLegalDetails, setShowFullLegalDetails] = useState(false);

  // Case notes, preview & chat states
  const [newNote, setNewNote] = useState('');
  const [counselorMsg, setCounselorMsg] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [togglingAi, setTogglingAi] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [closureSummary, setClosureSummary] = useState('');
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [casePdfUrl, setCasePdfUrl] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Custody & Security Action States
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [showCommitModal, setShowCommitModal] = useState(false);
  const [commitNotes, setCommitNotes] = useState('CPC Guidance Counselor has assumed formal custody. Confidential restorative care and zero-retaliation safeguards are active.');
  const [committing, setCommitting] = useState(false);
  const [showCsuModal, setShowCsuModal] = useState(false);
  const [csuNotes, setCsuNotes] = useState('Campus escort and perimeter monitoring deployed to designated hotspots.');
  const [csuHotspots, setCsuHotspots] = useState('Main Gate, Canteen Breezeway, South Stairwell');
  const [dispatchingCsu, setDispatchingCsu] = useState(false);

  // Dismissal Action States
  const [showDismissModal, setShowDismissModal] = useState(false);
  const [dismissalReason, setDismissalReason] = useState('Prank / Troll Submission');
  const [dismissalNotes, setDismissalNotes] = useState('');
  const [dismissing, setDismissing] = useState(false);

  const handleDismissCase = async () => {
    if (!caseData) return;
    setDismissing(true);
    try {
      await api.dismissCase(caseId, {
        dismissal_reason: dismissalReason,
        dismissal_notes: dismissalNotes.trim(),
      });
      await fetchCaseDetail();
      setShowDismissModal(false);
    } catch (err: any) {
      alert(err.message || 'Failed to dismiss case.');
    } finally {
      setDismissing(false);
    }
  };

  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  const scrollToChatBottom = () => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (activeTab === 'chat') {
      setTimeout(scrollToChatBottom, 100);
    }
  }, [activeTab, caseData?.messages]);

  const fetchCaseDetail = async () => {
    setLoading(true);
    try {
      const data = await api.getCaseDetails(caseId);
      setCaseData(data);
      if (data.closure_summary && !closureSummary) {
        setClosureSummary(data.closure_summary);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && caseId) {
      fetchCaseDetail();
    }
  }, [isOpen, caseId]);

  const handleToggleAiControl = async () => {
    if (!caseData) return;
    setTogglingAi(true);
    try {
      await api.toggleAiChat(caseId);
      await fetchCaseDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to toggle AI chat control.');
    } finally {
      setTogglingAi(false);
    }
  };

  const handleSendCounselorMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!counselorMsg.trim() || !caseData) return;

    const outgoing = counselorMsg.trim();
    const tempCounselorMsg: CaseMessage = {
      message_id: Date.now(),
      report_id: caseData.case_id,
      sender_type: 'COUNSELOR',
      sender_name: 'School Counselor',
      message_text: outgoing,
      created_at: new Date().toISOString(),
    };
    setCaseData(prev => prev ? {
      ...prev,
      messages: [...prev.messages, tempCounselorMsg]
    } : null);
    setCounselorMsg('');
    setSendingMsg(true);
    setTimeout(scrollToChatBottom, 50);

    try {
      await api.sendCounselorMessage(caseId, outgoing);
      await fetchCaseDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to send message.');
    } finally {
      setSendingMsg(false);
      setTimeout(scrollToChatBottom, 100);
    }
  };

  const handleAddCaseNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim() || !caseData) return;

    try {
      const updatedNotes = (caseData.case_notes ? caseData.case_notes + '\n\n' : '') +
        `[${new Date().toISOString().slice(0, 16)}] ${newNote.trim()}`;
      await api.updateCaseStatus(caseId, caseData.case_status, updatedNotes);
      setNewNote('');
      fetchCaseDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to update case notes.');
    }
  };

  const handleCloseCase = async () => {
    if (!closureSummary.trim()) {
      alert('Please provide a formal closure summary and reconciliation findings.');
      return;
    }
    setUpdatingStatus(true);
    try {
      await api.closeCase(caseId, closureSummary.trim());
      await fetchCaseDetail();
      alert('Case successfully resolved under DepEd RA 10627 Restorative Justice protocols!');
    } catch (err: any) {
      alert(err.message || 'Failed to resolve case. Please ensure Pre-Conference and Mediation milestones are completed.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleExportCasePdf = async () => {
    if (!caseData) return;
    setGeneratingPdf(true);
    try {
      const isOsa = caseData.routed_department?.toLowerCase().includes('college') ||
                    caseData.routed_department?.toLowerCase().includes('osa');
      const res = await api.generateCompliancePDF({
        case_id: caseId,
        school_id: caseData.school_id,
        report_type: isOsa ? 'COLLEGE_OSA' : 'DEPED_RA10627',
        report_period: 'SY 2025-2026 Restorative Case Docket',
      });
      setCasePdfUrl(res.download_url);
      window.open(res.download_url, '_blank');
    } catch (err: any) {
      alert(err.message || 'Failed to generate official compliance PDF document.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleReverseImageSearch = (imgRelativeUrl: string) => {
    const fullUrl = window.location.origin + imgRelativeUrl;
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (isLocal) {
      window.open('https://lens.google.com/', '_blank');
      alert('Google Lens opened in a new tab!\n\nNote: Because this is a local development server (localhost), external web search engines cannot directly fetch localhost URLs. You can drag and drop or paste this evidence image directly into the open Google Lens tab to search for its internet origins.');
    } else {
      window.open(`https://lens.google.com/uploadbyurl?url=${encodeURIComponent(fullUrl)}`, '_blank');
    }
  };

  const handleCommitToCase = async (e: React.FormEvent) => {
    e.preventDefault();
    setCommitting(true);
    try {
      await api.commitToCase(caseId, {
        staff_commitment_notes: commitNotes.trim(),
        primary_lead_desk: 'Guidance Counselor / CPC',
        notify_student: true,
      });
      setShowCommitModal(false);
      await fetchCaseDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to commit to case.');
    } finally {
      setCommitting(false);
    }
  };

  const handleToggleCsu = async (dispatch: boolean) => {
    setDispatchingCsu(true);
    try {
      const fullNotes = dispatch
        ? `${csuNotes.trim()} | Target Hotspots: ${csuHotspots.trim()}`
        : 'Patrol recalled. Campus zone verified secure.';
      await api.dispatchCSU(caseId, {
        csu_dispatched: dispatch,
        csu_dispatch_notes: fullNotes,
        campus_hotspots: csuHotspots.trim(),
      });
      setShowCsuModal(false);
      await fetchCaseDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to update CSU dispatch status.');
    } finally {
      setDispatchingCsu(false);
    }
  };

  if (!isOpen) return null;

  const displayTitle = caseData?.title
    ? (caseData.title.charAt(0).toUpperCase() + caseData.title.slice(1))
    : `${caseData?.bullying_type || 'Confidential'} Bullying Incident`;
  const threatValue = (caseData?.threat_score ?? caseData?.triage?.threat_score) ?? 0;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/60 backdrop-blur-lg animate-backdrop overflow-y-auto">
      <div className="relative w-full max-w-4xl my-auto rounded-3xl liquid-glass shadow-[0_32px_90px_-16px_rgba(15,23,42,0.42)] flex flex-col max-h-[90dvh] overflow-hidden text-slate-900 dark:text-slate-100 animate-modal-pop">
        {/* Subtle Top Aurora Sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-r from-sky-400/15 via-indigo-400/10 to-cyan-400/15 blur-xl"
        />

        {/* Liquid Glass Minimalist Header */}
        <div className="relative z-10 flex items-center justify-between px-4 sm:px-6 py-4 border-b border-white/50 dark:border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-1.5 rounded-2xl neu-pill shrink-0">
              <BraveSpaceLogo size={32} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-bold text-[11px] px-2.5 py-0.5 rounded-full neu-pill text-slate-800 dark:text-slate-200">
                  {caseData?.anonymous_token || `CASE #${caseId}`}
                </span>
                {caseData?.case_status && (
                  <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                    caseData.case_status === 'RESOLVED'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
                      : caseData.case_status === 'DISMISSED'
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/40'
                      : 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/40'
                  }`}>
                    {caseData.case_status.replace(/_/g, ' ')}
                  </span>
                )}
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hidden sm:inline truncate">
                  • {caseData?.school_name}
                </span>
              </div>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white mt-1 truncate">
                {displayTitle}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {caseData && (
              <SeverityBadge
                severity={caseData.severity_level}
                threatScore={threatValue}
                size="sm"
              />
            )}
            <button
              type="button"
              onClick={() => setPreviewModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 neu-pill btn-tactile"
              title="Preview official compliance document"
            >
              <Eye className="w-3.5 h-3.5 text-sky-500" />
              <span>PDF Doc</span>
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors btn-tactile"
              aria-label="Close dossier"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Neumorphic Pill Tab Navigation */}
        <div data-tour="dossier-tabs" className="relative z-10 px-3 sm:px-6 py-2.5 border-b border-white/40 dark:border-white/10">
          <div className="flex items-center gap-1 p-1 rounded-2xl neu-inset text-xs font-semibold overflow-x-auto no-scrollbar">
            {[
              { key: 'overview', label: 'Overview', icon: FileText },
              { key: 'analysis', label: 'AI Summary', icon: Sparkles },
              { key: 'restorative', label: 'Restorative', icon: HeartHandshake, badge: caseData?.case_status === 'RESOLVED' ? 'Done' : undefined },
              { key: 'chat', label: 'Chat', icon: MessageSquare, count: caseData?.messages?.length },
              { key: 'notes', label: 'Notes', icon: BookOpen },
              { key: 'close', label: 'Sign-Off', icon: CheckCircle2, badge: caseData?.case_status === 'RESOLVED' ? 'Resolved' : undefined },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as any)}
                  className={`px-3.5 py-2 rounded-xl transition-all duration-200 flex items-center gap-1.5 whitespace-nowrap ${
                    isActive
                      ? 'neu-pill text-sky-600 dark:text-sky-300 font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {tab.count !== undefined && tab.count > 0 && (
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300">
                      {tab.count}
                    </span>
                  )}
                  {tab.badge && (
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5 sm:space-y-6">
          {loading || !caseData ? (
            <div className="py-20 text-center text-xs text-slate-400 font-mono">
              <RefreshCw className="w-6 h-6 text-sky-500 animate-spin mx-auto mb-2" />
              Loading case file...
            </div>
          ) : (
            <>
              {/* TAB 1: CALM EXECUTIVE OVERVIEW */}
              {activeTab === 'overview' && (
                <div data-tour="dossier-overview" className="space-y-4 animate-tab-fade">
                  
                  {/* Top Status & Guidance Action Bar */}
                  <div data-tour="dossier-custody-bar" className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${caseData.staff_committed_at ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`} />
                      <div>
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {caseData.staff_committed_at ? 'Formal Case Custody Pledged' : 'Awaiting Counselor Intake Pledge'}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {caseData.staff_committed_at
                            ? 'Zero-retaliation safe spaces protection active under DepEd RA 10627'
                            : 'Mandated Child Protection Committee review • DepEd Order No. 40, s. 2012'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0 flex-wrap">
                      {!caseData.staff_committed_at ? (
                        <button
                          type="button"
                          onClick={() => setShowCommitModal(true)}
                          className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-all shadow-sm flex items-center gap-1.5 btn-tactile"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Accept Custody
                        </button>
                      ) : (
                        <span className="px-3 py-1 rounded-lg text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Custody Assumed
                        </span>
                      )}

                      {/* CSU Physical Security Toggle */}
                      {caseData.csu_dispatched ? (
                        <button
                          type="button"
                          disabled={dispatchingCsu}
                          onClick={() => handleToggleCsu(false)}
                          className="px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700 text-xs font-medium transition-colors hover:bg-amber-100 btn-tactile"
                        >
                          Recall CSU Escort
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowCsuModal(true)}
                          className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-amber-400 text-xs font-medium transition-colors flex items-center gap-1.5 btn-tactile"
                          title="Deploy campus security patrol for physical hotspots"
                        >
                          <Radio className="w-3.5 h-3.5 text-amber-500" /> Dispatch CSU Escort
                        </button>
                      )}

                      {/* Dismiss as False / Unsubstantiated Button */}
                      {caseData.case_status === 'DISMISSED' ? (
                        <span className="px-3 py-1 rounded-lg text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-center gap-1.5">
                          <ShieldAlert className="w-3.5 h-3.5 text-rose-500" /> Dismissed
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowDismissModal(true)}
                          className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:border-rose-300 text-xs font-medium transition-colors flex items-center gap-1.5 btn-tactile"
                          title="Dismiss report as false, prank, troll, or unsubstantiated"
                        >
                          <ShieldAlert className="w-3.5 h-3.5 text-rose-500" /> Dismiss Report
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Dismissed Case Status Banner if applicable */}
                  {caseData.case_status === 'DISMISSED' && (
                    <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-start gap-3 text-xs animate-fade-in">
                      <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div className="font-bold text-rose-900 dark:text-rose-200 flex items-center gap-2">
                          <span>Case Formally Dismissed (Unsubstantiated / False Report)</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-300 font-bold uppercase">Archived</span>
                        </div>
                        <p className="text-rose-700 dark:text-rose-300 text-[11px] leading-relaxed">
                          This complaint was officially dismissed from active guidance docket. {caseData.closure_summary || 'Classified as false or unsubstantiated submission. Maintained in immutable audit archive for legal compliance.'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 1. PRIMARY AI GUIDANCE CARD (Brief, Luminous Liquid Glass) */}
                  {caseData.triage && (
                    <div className="p-5 rounded-3xl liquid-glass border-sky-400/50 dark:border-sky-500/40 space-y-3.5 animate-fade-in">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white leading-tight">
                              AI Guidance & Intake Recommendation
                            </h4>
                            <span className="text-[11px] font-medium text-sky-600 dark:text-sky-400">
                              {caseData.triage.categorization} • {Math.round(caseData.triage.confidence_score * 100)}% Confidence
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveTab('analysis')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl neu-pill font-bold text-sky-600 dark:text-sky-400 text-xs btn-tactile self-start sm:self-center shrink-0"
                        >
                          Action Plan <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Concise, Scannable Assessment */}
                      <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed font-medium">
                        {cleanAiReasoning(caseData.triage.reasoning)}
                      </p>

                      {/* Inline Quick-Glance Metrics Pill Row */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/60 dark:border-white/10 text-[11px] font-semibold">
                        <span className="px-2.5 py-1 rounded-full neu-pill text-slate-700 dark:text-slate-200">
                          {caseData.bullying_type} • {caseData.location || 'Campus'}
                        </span>
                        <span className="px-2.5 py-1 rounded-full neu-pill text-sky-700 dark:text-sky-300">
                          {caseData.routed_department === 'K12_BasicEd' ? 'DepEd K-12 CPC' : 'College OSA'}
                        </span>
                        <span className="px-2.5 py-1 rounded-full neu-pill font-mono text-slate-800 dark:text-slate-200">
                          Threat: {threatValue}/100
                        </span>
                        <span className={`px-2.5 py-1 rounded-full neu-pill font-mono ${
                          (caseData.triage?.credibility_score ?? 85) >= 75
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : (caseData.triage?.credibility_score ?? 85) >= 50
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-rose-700 dark:text-rose-300'
                        }`}>
                          Credibility: {caseData.triage?.credibility_score ?? 85}%
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Visual Forensics Alert Banner if Stock/Faked Evidence Suspected */}
                  {caseData.triage && (caseData.triage.image_authenticity === 'SUSPECTED_INTERNET_STOCK' || caseData.triage.image_authenticity === 'FAKED_CHAT_GENERATOR') && (
                    <div className="p-4 rounded-2xl liquid-glass border-amber-400/60 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900 dark:text-amber-200 animate-fade-in">
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold text-xs sm:text-sm block">
                            Suspected {caseData.triage.image_authenticity === 'SUSPECTED_INTERNET_STOCK' ? 'Internet / Stock Photo' : 'Spoofed Chat Generator'}
                          </span>
                          <p className="text-[11px] opacity-90 mt-0.5">
                            Verify image origin with Google Lens before taking action.
                          </p>
                        </div>
                      </div>
                      {caseData.evidences && caseData.evidences.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const firstEv = caseData.evidences[0];
                            const cleanName = firstEv.file_name || (firstEv.file_path ? firstEv.file_path.split(/[/\\]/).pop() : 'evidence.jpg');
                            handleReverseImageSearch(`/uploads/${cleanName}`);
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shrink-0 btn-tactile flex items-center gap-1.5 shadow-sm whitespace-nowrap self-start sm:self-center"
                        >
                          <Search className="w-3.5 h-3.5" /> Google Lens
                        </button>
                      )}
                    </div>
                  )}

                  {/* 2. Primary Incident Statement & Evidence Card */}
                  <div className="p-5 rounded-3xl liquid-glass space-y-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-sky-500" />
                        <h4 className="font-semibold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Reported Incident Statement
                        </h4>
                      </div>
                      
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-slate-400 font-mono text-[11px]">
                          {caseData.date_of_incident ? new Date(caseData.date_of_incident).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recently Logged'}
                        </span>
                        {caseData.is_identity_revealed ? (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300 border border-cyan-200">
                            Disclosed: {caseData.revealed_name} ({caseData.revealed_grade_section})
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 flex items-center gap-1">
                            <Lock className="w-3 h-3 text-slate-400" /> Anonymous Student (RA 10173 Protected)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Student Narrative Statement */}
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border-l-4 border-sky-500 text-sm text-slate-900 dark:text-slate-100 leading-relaxed whitespace-pre-wrap font-medium">
                      "{caseData.description}"
                    </div>

                    {/* Attached Evidence Preview if available */}
                    {caseData.evidences && caseData.evidences.length > 0 && (
                      <div className="pt-2">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                            <ImageIcon className="w-3.5 h-3.5 text-sky-500" /> Attached Evidence ({caseData.evidences.length})
                          </span>
                          <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                            ✓ EXIF Purged
                          </span>
                        </div>
                        <div className="flex items-center gap-3 overflow-x-auto pb-1">
                          {caseData.evidences.map((ev) => {
                            const cleanName = ev.file_name || (ev.file_path ? ev.file_path.split(/[/\\]/).pop() : 'evidence.jpg');
                            const imgUrl = `/uploads/${cleanName}`;
                            return (
                              <div key={ev.evidence_id} className="flex flex-col gap-1.5 shrink-0">
                                <div
                                  onClick={() => setPreviewImage(imgUrl)}
                                  className="relative group w-24 h-24 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 shrink-0 cursor-pointer hover:border-sky-400 transition-all shadow-sm"
                                >
                                  <img
                                    src={imgUrl}
                                    alt={ev.file_name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                    onError={(e) => {
                                      (e.target as HTMLElement).style.display = 'none';
                                    }}
                                  />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                    <ZoomIn className="w-4 h-4" />
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleReverseImageSearch(imgUrl)}
                                  className="px-2 py-1 rounded-md bg-slate-100 hover:bg-sky-50 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-700 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-300 flex items-center justify-center gap-1 transition-colors"
                                  title="Reverse image search on Google Lens"
                                >
                                  <Search className="w-2.5 h-2.5" /> Reverse Lens
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* TAB 2: BRIEF, SCANNABLE AI & LEGAL SUMMARY (Liquid Glass + Neumorphism) */}
              {activeTab === 'analysis' && (
                <div data-tour="dossier-ai-summary" className="space-y-4 animate-tab-fade">
                  {caseData.triage && (() => {
                    const legal = getLegalDetails(caseData.triage.categorization);
                    const cred = caseData.triage.credibility_score ?? 85;
                    const distressLabel =
                      caseData.triage.sentiment_score <= -0.6
                        ? 'High Distress'
                        : caseData.triage.sentiment_score <= -0.2
                        ? 'Moderate Distress'
                        : 'Neutral Tone';
                    return (
                      <div className="space-y-4">
                        {/* 1. Three Visual Neumorphic Score Cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                          <div className="p-4 rounded-2xl neu-card space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-500 dark:text-slate-400">Threat Level</span>
                              <span className="font-mono font-extrabold text-slate-900 dark:text-white">
                                {caseData.triage.threat_score}/100
                              </span>
                            </div>
                            <div className="h-2 rounded-full neu-inset overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  caseData.triage.threat_score >= 80
                                    ? 'bg-gradient-to-r from-rose-500 to-pink-500'
                                    : caseData.triage.threat_score >= 55
                                    ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                                    : 'bg-gradient-to-r from-sky-500 to-indigo-500'
                                }`}
                                style={{ width: `${Math.min(100, Math.max(8, caseData.triage.threat_score))}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                              {caseData.triage.severity_level} Risk • {caseData.triage.routed_department === 'K12_BasicEd' ? 'K-12 CPC' : 'College OSA'}
                            </span>
                          </div>

                          <div className="p-4 rounded-2xl neu-card space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-500 dark:text-slate-400">AI Credibility</span>
                              <span className={`font-mono font-extrabold ${
                                cred >= 75 ? 'text-emerald-600 dark:text-emerald-400' : cred >= 50 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'
                              }`}>
                                {cred}%
                              </span>
                            </div>
                            <div className="h-2 rounded-full neu-inset overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  cred >= 75 ? 'bg-gradient-to-r from-emerald-400 to-teal-500' : cred >= 50 ? 'bg-gradient-to-r from-amber-400 to-orange-500' : 'bg-gradient-to-r from-rose-500 to-red-600'
                                }`}
                                style={{ width: `${Math.min(100, Math.max(8, cred))}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                              {caseData.triage.authenticity_assessment || 'High Reliability'}
                            </span>
                          </div>

                          <div className="p-4 rounded-2xl neu-card space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-500 dark:text-slate-400">Emotional Tone</span>
                              <span className="font-mono text-[11px] text-slate-500">
                                {caseData.triage.sentiment_score.toFixed(2)}
                              </span>
                            </div>
                            <div className="text-base font-extrabold text-slate-900 dark:text-white pt-0.5">
                              {distressLabel}
                            </div>
                            <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 block">
                              Target Response: &lt; 4 Hours
                            </span>
                          </div>
                        </div>

                        {/* Low Credibility Quick Dismiss Strip */}
                        {cred < 50 && (
                          <div className="p-4 rounded-2xl liquid-glass border-rose-400/60 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 text-rose-800 dark:text-rose-200">
                              <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
                              <span>
                                <strong>Low Credibility Flag:</strong> Likely prank, sparse, or unverified text. Review or dismiss safely.
                              </span>
                            </div>
                            {caseData.case_status !== 'DISMISSED' && (
                              <button
                                type="button"
                                onClick={() => setShowDismissModal(true)}
                                className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shrink-0 btn-tactile"
                              >
                                Dismiss Case
                              </button>
                            )}
                          </div>
                        )}

                        {/* 2. Brief Legal & Policy Match (No Dense Walls of Text) */}
                        <div className="p-5 rounded-3xl liquid-glass space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-2">
                              <Scale className="w-4 h-4 text-sky-500" /> {legal.title}
                            </span>
                            <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full neu-pill text-indigo-700 dark:text-indigo-300">
                              {legal.law}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                            <div className="p-3.5 rounded-2xl neu-inset space-y-1">
                              <span className="font-bold text-slate-900 dark:text-white block">Why It Applies</span>
                              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{legal.standard}</p>
                            </div>
                            <div className="p-3.5 rounded-2xl neu-inset space-y-1">
                              <span className="font-bold text-slate-900 dark:text-white block">Counselor Mandate</span>
                              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{legal.mandate}</p>
                            </div>
                          </div>
                        </div>

                        {/* 3. Recommended Next Steps (Clean Numbered Pills) */}
                        {caseData.triage.recommended_actions && (
                          <div className="p-5 rounded-3xl liquid-glass space-y-3">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-2">
                              <CheckSquare className="w-4 h-4 text-emerald-500" /> Recommended Next Steps
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                              {caseData.triage.recommended_actions.split(/\n+/).filter(Boolean).map((act, i) => (
                                <div key={i} className="p-3 rounded-2xl neu-pill text-slate-700 dark:text-slate-200 flex items-start gap-2.5 font-medium">
                                  <span className="w-5 h-5 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 font-mono font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                                    {i + 1}
                                  </span>
                                  <span>{act.replace(/^\d+\.\s*/, '')}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 4. Compact Visual Forensics & Reverse Search Bar */}
                        <div data-tour="dossier-forensics" className="p-4 rounded-2xl liquid-glass flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2.5">
                            <Search className="w-4 h-4 text-sky-500 shrink-0" />
                            <div>
                              <span className="font-bold text-slate-800 dark:text-slate-100 mr-2">Evidence Forensics:</span>
                              {caseData.triage.image_authenticity === 'AUTHENTIC_CAPTURE' ? (
                                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">✓ Authentic Capture</span>
                              ) : caseData.triage.image_authenticity === 'SUSPECTED_INTERNET_STOCK' ? (
                                <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">⚠ Suspected Stock Photo</span>
                              ) : caseData.triage.image_authenticity === 'FAKED_CHAT_GENERATOR' ? (
                                <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">⚠ Fake Chat Artifacts</span>
                              ) : (
                                <span className="text-[11px] text-slate-500">No Image Attached</span>
                              )}
                            </div>
                          </div>

                          {caseData.evidences && caseData.evidences.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                const firstEv = caseData.evidences[0];
                                const cleanName = firstEv.file_name || (firstEv.file_path ? firstEv.file_path.split(/[/\\]/).pop() : 'evidence.jpg');
                                handleReverseImageSearch(`/uploads/${cleanName}`);
                              }}
                              className="px-3.5 py-1.5 rounded-xl neu-pill text-sky-700 dark:text-sky-300 text-xs font-bold flex items-center gap-1.5 btn-tactile self-start sm:self-center shrink-0"
                            >
                              <Search className="w-3.5 h-3.5" /> Reverse Search (Google Lens) <ExternalLink className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* TAB 3: RESTORATIVE JUSTICE WORKFLOW */}
              {activeTab === 'restorative' && (
                <div data-tour="rj-workflow" className="space-y-4 animate-tab-fade">
                  {/* Neumorphic 3-Step Restorative Stepper */}
                  <div data-tour="rj-stepper" className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl neu-inset text-xs font-semibold">
                    {[
                      {
                        key: 'preconf',
                        step: '01',
                        label: 'Pre-Conference',
                        icon: UserCheck,
                        done: !!caseData.mediation?.pre_conference_done,
                      },
                      {
                        key: 'mediation',
                        step: '02',
                        label: 'Peace Circle',
                        icon: HeartHandshake,
                        done: !!(caseData.mediation?.session_outcome && caseData.mediation.session_outcome !== 'PENDING'),
                      },
                      {
                        key: 'agreement',
                        step: '03',
                        label: 'Repair Compact',
                        icon: FileCheck,
                        done: !!caseData.agreement,
                      },
                    ].map((item) => {
                      const Icon = item.icon;
                      const isActive = restorativeSubTab === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setRestorativeSubTab(item.key as any)}
                          className={`px-3 py-2.5 rounded-xl transition-all duration-200 btn-tactile flex items-center justify-center gap-2 ${
                            isActive
                              ? 'neu-pill text-sky-600 dark:text-sky-300 font-bold'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold shrink-0 ${
                              item.done
                                ? 'bg-emerald-500 text-white'
                                : isActive
                                ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white'
                                : 'bg-slate-200/80 dark:bg-slate-800 text-slate-500'
                            }`}
                          >
                            {item.done ? <Check className="w-3 h-3 stroke-[3]" /> : item.step}
                          </span>
                          <Icon className="w-3.5 h-3.5 hidden sm:inline shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {restorativeSubTab === 'preconf' && (
                    <div data-tour="rj-preconf" className="animate-tab-fade">
                      <PreConferenceForm
                        caseId={caseId}
                        initialData={caseData.mediation}
                        onSuccess={fetchCaseDetail}
                      />
                    </div>
                  )}

                  {restorativeSubTab === 'mediation' && (
                    <div data-tour="rj-mediation" className="animate-tab-fade">
                      <MediationManager
                        caseId={caseId}
                        initialData={caseData.mediation}
                        onSuccess={fetchCaseDetail}
                      />
                    </div>
                  )}

                  {restorativeSubTab === 'agreement' && (
                    <div data-tour="rj-agreement" className="animate-tab-fade">
                      <AgreementTracker
                        caseId={caseId}
                        initialData={caseData.agreement}
                        onSuccess={fetchCaseDetail}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: DIRECT 2-WAY ENCRYPTED CHAT */}
              {activeTab === 'chat' && (
                <div data-tour="dossier-chat" className="space-y-3.5 animate-tab-fade">
                  {/* Frosted Liquid Glass AI Handover Banner */}
                  <div className="p-4 rounded-3xl liquid-glass flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 text-white shadow-md ${
                          caseData.ai_chat_active !== false
                            ? 'bg-gradient-to-br from-sky-500 to-indigo-600'
                            : 'bg-gradient-to-br from-emerald-500 to-teal-600'
                        }`}
                      >
                        {caseData.ai_chat_active !== false ? <Bot className="w-5 h-5" /> : <UserCheck className="w-5 h-5" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                            {caseData.ai_chat_active !== false ? 'AI Companion Active' : 'Live Counselor Mode'}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/40">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            E2E Encrypted
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                          {caseData.ai_chat_active !== false
                            ? 'Gemini is providing trauma-informed first aid. Take over anytime.'
                            : 'AI paused — you are replying directly to the anonymous student.'}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={togglingAi}
                      onClick={handleToggleAiControl}
                      className="px-3.5 py-2 rounded-xl neu-pill text-xs font-bold text-sky-700 dark:text-sky-300 transition-all shrink-0 btn-tactile self-start sm:self-center"
                    >
                      {togglingAi ? 'Updating...' : caseData.ai_chat_active !== false ? 'Take Over Thread' : 'Return to AI'}
                    </button>
                  </div>

                  {/* Recessed Liquid Glass Messages Feed */}
                  <div className="p-4 rounded-3xl neu-inset space-y-3.5 max-h-80 overflow-y-auto">
                    {caseData.messages && caseData.messages.length === 0 ? (
                      <div className="py-12 text-center space-y-2">
                        <div className="w-10 h-10 rounded-2xl neu-pill flex items-center justify-center mx-auto text-sky-500">
                          <MessageSquare className="w-5 h-5" />
                        </div>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          No messages exchanged yet in this thread.
                        </p>
                      </div>
                    ) : (
                      caseData.messages && caseData.messages.map((msg) => {
                        const isCounselor = msg.sender_type === 'COUNSELOR';
                        const isAI = msg.sender_type === 'AI';
                        const isSystem = msg.sender_type === 'SYSTEM';

                        if (isSystem) {
                          return (
                            <div key={msg.message_id} className="flex justify-center my-1">
                              <span className="text-[11px] font-mono neu-pill text-slate-600 dark:text-slate-300 px-3 py-1 rounded-full">
                                {msg.message_text}
                              </span>
                            </div>
                          );
                        }

                        return (
                          <div
                            key={msg.message_id}
                            className={`flex flex-col ${isCounselor ? 'items-end' : 'items-start'} animate-message-pop`}
                          >
                            <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="font-bold text-slate-700 dark:text-slate-200">
                                {isAI ? 'BraveSpace AI' : msg.sender_name}
                              </span>
                              <span>•</span>
                              <span className="font-mono text-[10px]">
                                {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <div
                              className={`p-3.5 rounded-2xl max-w-[85%] sm:max-w-lg text-xs leading-relaxed ${
                                isCounselor
                                  ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white rounded-tr-sm shadow-lg shadow-sky-500/20'
                                  : isAI
                                  ? 'liquid-glass border-emerald-400/40 text-slate-900 dark:text-slate-100 rounded-tl-sm'
                                  : 'neu-card text-slate-900 dark:text-slate-100 rounded-tl-sm'
                              }`}
                            >
                              <FormattedChatMessage
                                text={msg.message_text}
                                isAI={isAI}
                                isCounselor={isCounselor}
                              />
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={chatBottomRef} />
                  </div>

                  {/* Quick-Reply Suggestion Chips */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {[
                      "You're safe here — I've received your report and I'm reviewing it now.",
                      "Would you feel comfortable meeting privately at the Guidance Office?",
                      "Campus safety monitoring has been alerted to keep you safe.",
                    ].map((quick, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCounselorMsg(quick)}
                        className="px-3 py-1.5 rounded-full neu-pill text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-300 whitespace-nowrap transition-colors btn-tactile"
                      >
                        + {quick.slice(0, 42)}{quick.length > 42 ? '…' : ''}
                      </button>
                    ))}
                  </div>

                  {/* Floating Pill Composer */}
                  <form onSubmit={handleSendCounselorMessage} className="flex items-center gap-2 p-1.5 rounded-2xl liquid-glass">
                    <input
                      type="text"
                      placeholder="Write a supportive message to the student..."
                      value={counselorMsg}
                      onChange={(e) => setCounselorMsg(e.target.value)}
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-transparent text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={sendingMsg || !counselorMsg.trim()}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-md shadow-sky-500/25 disabled:opacity-40 btn-tactile"
                    >
                      {sendingMsg ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      Send
                    </button>
                  </form>
                </div>
              )}

              {/* TAB 5: COUNSELOR LOG & NOTES */}
              {activeTab === 'notes' && (() => {
                const rawEntries = (caseData.case_notes || '')
                  .split(/\n\n+/)
                  .map((entry) => entry.trim())
                  .filter(Boolean);
                return (
                  <div data-tour="dossier-notes" className="space-y-4 animate-tab-fade">
                    {/* Header & Timeline Ledger */}
                    <div className="p-4 sm:p-5 rounded-3xl liquid-glass space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
                            <BookOpen className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">
                              Confidential Case Notes
                            </h4>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              Timestamped guidance log • Staff-only visibility
                            </span>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full neu-pill font-mono text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          {rawEntries.length} {rawEntries.length === 1 ? 'Entry' : 'Entries'}
                        </span>
                      </div>

                      {/* Timeline Cards */}
                      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                        {rawEntries.length === 0 ? (
                          <div className="p-6 rounded-2xl neu-inset text-center text-xs text-slate-500 dark:text-slate-400">
                            No counseling notes logged yet. Add your first observation below.
                          </div>
                        ) : (
                          rawEntries.map((entry, idx) => {
                            const match = entry.match(/^\[([^\]]+)\]\s*([\s\S]*)$/);
                            const timestamp = match ? match[1] : null;
                            const body = match ? match[2] : entry;
                            return (
                              <div key={idx} className="p-3.5 rounded-2xl neu-card flex items-start gap-3">
                                <span className="w-2 h-2 rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 mt-1.5 shrink-0" />
                                <div className="min-w-0 flex-1 space-y-1">
                                  {timestamp && (
                                    <span className="inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-700 dark:text-sky-300">
                                      {timestamp.replace('T', ' ')}
                                    </span>
                                  )}
                                  <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap font-medium">
                                    {body}
                                  </p>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* New Note Composer Card */}
                    <form onSubmit={handleAddCaseNote} className="p-4 sm:p-5 rounded-3xl liquid-glass space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          Add New Log Entry
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {['Counseling Session:', 'Parent Conference:', 'Safety Check-In:'].map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => setNewNote((prev) => (prev ? `${prev} ${tag} ` : `${tag} `))}
                              className="px-2.5 py-1 rounded-full neu-pill text-[10px] font-bold text-sky-700 dark:text-sky-300 btn-tactile"
                            >
                              + {tag.replace(':', '')}
                            </button>
                          ))}
                        </div>
                      </div>

                      <textarea
                        rows={3}
                        placeholder="Log counseling interaction, parent conference, or follow-up observation..."
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        className="w-full p-3.5 rounded-2xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400/50 leading-relaxed"
                      />

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={!newNote.trim()}
                          className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs transition-all shadow-lg shadow-sky-500/25 disabled:opacity-40 btn-tactile"
                        >
                          Append Entry
                        </button>
                      </div>
                    </form>
                  </div>
                );
              })()}

              {/* TAB 6: CLOSURE PROTOCOL */}
              {activeTab === 'close' && (
                <div data-tour="dossier-signoff" className="space-y-4 animate-tab-fade">
                  {caseData.case_status === 'RESOLVED' ? (
                    <div className="p-5 sm:p-6 rounded-3xl liquid-glass border-emerald-400/50 dark:border-emerald-500/40 space-y-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 shrink-0">
                          <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <div>
                          <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                            Case Officially Resolved & Archived
                          </h4>
                          <span className="text-xs text-emerald-700 dark:text-emerald-300 font-mono font-semibold">
                            Resolved: {caseData.resolved_at ? new Date(caseData.resolved_at).toLocaleDateString() : 'Recently'} • DepEd RA 10627 Compliant
                          </span>
                        </div>
                      </div>

                      <div className="p-4 rounded-2xl neu-inset bg-white/40 dark:bg-slate-900/40 text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap font-medium">
                        {caseData.closure_summary || closureSummary || 'Reconciliation completed. Mutual respect pact verified.'}
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setPreviewModalOpen(true)}
                          className="px-4 py-2.5 rounded-2xl neu-pill text-slate-700 dark:text-slate-200 text-xs font-bold btn-tactile flex items-center gap-1.5"
                        >
                          <Eye className="w-3.5 h-3.5 text-sky-500" /> Preview Compliance Doc
                        </button>
                        <button
                          type="button"
                          onClick={handleExportCasePdf}
                          disabled={generatingPdf}
                          className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-500/25 btn-tactile"
                        >
                          {generatingPdf ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                          Download Official DepEd PDF
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* 3-Item Visual Restorative Readiness Strip */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {[
                          {
                            label: 'Pre-Conference',
                            done: !!caseData.mediation?.pre_conference_done,
                            subTab: 'preconf' as const,
                          },
                          {
                            label: 'Peace Circle',
                            done: !!(caseData.mediation?.session_outcome && caseData.mediation.session_outcome !== 'PENDING'),
                            subTab: 'mediation' as const,
                          },
                          {
                            label: 'Repair Compact',
                            done: !!caseData.agreement,
                            subTab: 'agreement' as const,
                          },
                        ].map((m) => (
                          <button
                            key={m.label}
                            type="button"
                            onClick={() => {
                              setRestorativeSubTab(m.subTab);
                              setActiveTab('restorative');
                            }}
                            className={`p-3.5 rounded-2xl flex items-center justify-between gap-2 text-left transition-all btn-tactile ${
                              m.done
                                ? 'liquid-glass border-emerald-400/50 dark:border-emerald-500/40'
                                : 'neu-card'
                            }`}
                          >
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                                {m.label}
                              </span>
                              <span className={`text-[10px] font-mono font-bold ${m.done ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                                {m.done ? '✓ Completed' : 'Recommended'}
                              </span>
                            </div>
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                                m.done
                                  ? 'bg-emerald-500 text-white'
                                  : 'neu-inset text-amber-500'
                              }`}
                            >
                              {m.done ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <ChevronRight className="w-3.5 h-3.5" />}
                            </span>
                          </button>
                        ))}
                      </div>

                      {/* Formal Resolution Sign-Off Card */}
                      <div className="p-5 rounded-3xl liquid-glass space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shrink-0">
                              <ShieldCheck className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white leading-tight">
                                Formal Case Resolution Sign-Off
                              </h4>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                DepEd Order No. 40 • Verify repair fulfillment & zero retaliation
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {[
                              {
                                label: 'Reconciliation Verified',
                                text: 'Both parties completed restorative dialogue with mutual respect pact verified. No retaliation reported during follow-up monitoring.',
                              },
                              {
                                label: 'Compact Fulfilled',
                                text: 'Offender fulfilled all Behavioral Repair Compact commitments and reflection sessions. Affected student confirmed feeling safe on campus.',
                              },
                            ].map((tpl) => (
                              <button
                                key={tpl.label}
                                type="button"
                                onClick={() => setClosureSummary(tpl.text)}
                                className="px-2.5 py-1 rounded-full neu-pill text-[10px] font-bold text-emerald-700 dark:text-emerald-300 btn-tactile"
                              >
                                + {tpl.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                            Reconciliation Findings & Resolution Summary <span className="text-rose-500">*</span>
                          </label>
                          <textarea
                            rows={4}
                            placeholder="Summarize the reconciliation outcome, behavioral agreement fulfillment, and guidance conclusion..."
                            value={closureSummary}
                            onChange={(e) => setClosureSummary(e.target.value)}
                            className="w-full p-3.5 rounded-2xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/50 leading-relaxed"
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={() => setPreviewModalOpen(true)}
                            className="px-4 py-2.5 rounded-2xl neu-pill text-slate-700 dark:text-slate-200 text-xs font-bold btn-tactile flex items-center gap-1.5"
                          >
                            <Eye className="w-3.5 h-3.5 text-sky-500" /> Preview Report
                          </button>
                          <button
                            type="button"
                            disabled={updatingStatus || !closureSummary.trim()}
                            onClick={handleCloseCase}
                            className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-xs transition-all flex items-center gap-1.5 disabled:opacity-40 shadow-lg shadow-emerald-500/25 btn-tactile"
                          >
                            {updatingStatus ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                            Resolve Case File
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Compliance Report Preview Modal */}
      <ComplianceReportPreviewModal
        caseId={caseId}
        isOpen={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
      />

      {/* Custody Pledge Modal */}
      {showCommitModal && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <HeartHandshake className="w-4 h-4 text-sky-500" /> Accept Formal Case Custody
              </span>
              <button
                type="button"
                onClick={() => setShowCommitModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Accepting custody designates you as the lead guidance counselor responsible for confidential psycho-social care and restorative justice processing.
            </p>

            <form onSubmit={handleCommitToCase} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Initial Handling Notes
                </label>
                <textarea
                  rows={3}
                  value={commitNotes}
                  onChange={(e) => setCommitNotes(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCommitModal(false)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={committing || !commitNotes.trim()}
                  className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium transition-colors"
                >
                  {committing ? 'Saving...' : 'Confirm Custody'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSU Escort Modal */}
      {showCsuModal && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Radio className="w-4 h-4 text-amber-500" /> Deploy CSU Campus Security Patrol
              </span>
              <button
                type="button"
                onClick={() => setShowCsuModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              CSU marshals monitor gates and hallways to prevent violence or harassment. Marshals do not conduct counseling.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Designated Campus Hotspots
                </label>
                <input
                  type="text"
                  value={csuHotspots}
                  onChange={(e) => setCsuHotspots(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Directives & Notes
                </label>
                <textarea
                  rows={2}
                  value={csuNotes}
                  onChange={(e) => setCsuNotes(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCsuModal(false)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={dispatchingCsu || !csuNotes.trim()}
                onClick={() => handleToggleCsu(true)}
                className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium transition-colors"
              >
                {dispatchingCsu ? 'Deploying...' : 'Deploy Patrol'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dismiss Case Confirmation Modal */}
      {showDismissModal && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade-in overflow-y-auto">
          <div className="relative w-full max-w-md my-auto bg-white dark:bg-slate-900 rounded-2xl border border-rose-500/40 p-5 shadow-2xl space-y-4 animate-modal-pop text-left max-h-[calc(100vh-2rem)] overflow-y-auto flex flex-col">
            <div className="shrink-0 flex items-center justify-between pb-2 border-b border-rose-100 dark:border-rose-900/50">
              <span className="font-bold text-sm text-rose-700 dark:text-rose-400 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-500" /> Dismiss Incident Report
              </span>
              <button
                type="button"
                onClick={() => setShowDismissModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Dismissing this report flags it as false, troll, prank, or unsubstantiated. The case will be closed and removed from active docket while preserving an immutable audit record for compliance.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Primary Dismissal Reason
                </label>
                <select
                  value={dismissalReason}
                  onChange={(e) => setDismissalReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-rose-500"
                >
                  <option value="Prank / Troll Submission">Prank / Troll Submission (Meme / Nonsense Text)</option>
                  <option value="Malicious / Fabricated Accusation">Malicious / Fabricated Accusation (False Claim)</option>
                  <option value="Duplicate or Spam Report">Duplicate or Spam Report</option>
                  <option value="Unsubstantiated / Inconclusive Findings">Unsubstantiated / Inconclusive Findings</option>
                  <option value="Resolved Informally / Mistaken Report">Resolved Informally / Mistaken Report</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Counselor Investigative Notes
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Reviewed narrative and evidence. Identified as troll text with zero corroborating details. Report dismissed."
                  value={dismissalNotes}
                  onChange={(e) => setDismissalNotes(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-rose-500 resize-none leading-relaxed"
                />
              </div>

              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-[11px] text-slate-500 space-y-0.5">
                <span className="font-semibold block text-slate-700 dark:text-slate-300">Compliance Audit Notice</span>
                <p>An immutable log entry will be saved with your counselor identity and timestamp.</p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowDismissModal(false)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={dismissing}
                onClick={handleDismissCase}
                className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 btn-tactile disabled:opacity-50"
              >
                {dismissing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Dismissing...
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5" /> Confirm Dismissal
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Image Lightbox */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-3xl max-h-[85vh] flex flex-col items-center animate-modal-pop" onClick={(e) => e.stopPropagation()}>
            <div className="w-full flex items-center justify-between pb-2 text-white text-xs">
              <span className="font-mono text-slate-300 truncate max-w-[240px]">
                {previewImage.split('/').pop()}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleReverseImageSearch(previewImage)}
                  className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold flex items-center gap-1.5 shadow-sm btn-tactile text-xs"
                >
                  <Search className="w-3 h-3" /> Search Google Lens
                </button>
                <a
                  href={previewImage}
                  download
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium flex items-center gap-1 border border-slate-700 text-xs"
                >
                  <Download className="w-3 h-3" /> Save
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="p-1 rounded-lg text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <img
              src={previewImage}
              alt="Evidence Full Preview"
              className="max-w-full max-h-[75vh] object-contain rounded-xl border border-slate-700 shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};