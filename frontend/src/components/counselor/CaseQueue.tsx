import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../api/client';
import { CaseSummary, User } from '../../types';
import { SeverityBadge } from '../common/SeverityBadge';
import { CaseDetailModal } from './CaseDetailModal';
import {
  Search, Filter, Clock, Eye, AlertTriangle, CheckCircle2,
  RefreshCw, School, Shield, User as UserIcon, ArrowUpRight, Sparkles,
  Inbox, FileText, ChevronRight, X, ShieldAlert
} from 'lucide-react';

interface CaseQueueProps {
  initialDepartment?: string;
  currentUser?: User | null;
}

export const CaseQueue: React.FC<CaseQueueProps> = ({
  initialDepartment = 'All',
  currentUser,
}) => {
  const isCounselor = currentUser?.role === 'Counselor';
  const defaultDept = isCounselor ? (currentUser.department || 'K12_BasicEd') : initialDepartment;

  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCaseId, setSelectedCaseId] = useState<number | null>(null);
  const [initialDossierTab, setInitialDossierTab] = useState<'overview' | 'analysis' | 'restorative' | 'chat' | 'notes' | 'close'>('overview');
  const [initialRestorativeSubTab, setInitialRestorativeSubTab] = useState<'preconf' | 'mediation' | 'agreement'>('preconf');
  const pendingOpenRef = useRef<{ openFirst?: boolean; preferUnresolved?: boolean; dossierTab?: any; subTab?: any } | null>(null);

  // Docket Tab vs AI Spam Quarantine Tab
  const [activeTab, setActiveTab] = useState<'docket' | 'quarantine'>('docket');
  const [quarantineCount, setQuarantineCount] = useState<number>(0);
  const [restoringCaseId, setRestoringCaseId] = useState<number | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [departmentFilter, setDepartmentFilter] = useState(defaultDept);
  const [dismissAlert, setDismissAlert] = useState(false);

  // Sync department filter if currentUser or initialDepartment changes
  useEffect(() => {
    const targetDept = isCounselor ? (currentUser?.department || 'K12_BasicEd') : initialDepartment;
    setDepartmentFilter(targetDept);
  }, [currentUser?.user_id, currentUser?.department, initialDepartment, isCounselor]);

  // Quick Dismiss Modal State for Mid/Low Credibility Reports
  const [caseToDismiss, setCaseToDismiss] = useState<CaseSummary | null>(null);
  const [dismissalReason, setDismissalReason] = useState('Prank / Troll Submission');
  const [dismissalNotes, setDismissalNotes] = useState('');
  const [dismissing, setDismissing] = useState(false);

  const handleQuickDismiss = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!caseToDismiss) return;
    setDismissing(true);
    try {
      await api.dismissCase(caseToDismiss.case_id, {
        dismissal_reason: dismissalReason,
        dismissal_notes: dismissalNotes.trim() || `Quick dismissed from case docket. (AI Credibility: ${caseToDismiss.credibility_score ?? 'N/A'}%)`,
      });
      setCaseToDismiss(null);
      setDismissalNotes('');
      await fetchCases();
    } catch (err: any) {
      alert(err.message || 'Failed to dismiss case.');
    } finally {
      setDismissing(false);
    }
  };

  const handleRestoreCase = async (caseId: number) => {
    setRestoringCaseId(caseId);
    try {
      await api.restoreQuarantine(caseId);
      await fetchCases();
    } catch (err: any) {
      alert(err.message || 'Failed to restore case from quarantine.');
    } finally {
      setRestoringCaseId(null);
    }
  };

  const fetchCases = async () => {
    setLoading(true);
    try {
      const effectiveDept = isCounselor ? (currentUser?.department || 'K12_BasicEd') : departmentFilter;
      const data = await api.listCases({
        department: effectiveDept,
        status: statusFilter,
        severity: severityFilter,
        tab: activeTab,
      });
      setCases(data);

      // Check quarantine count to display count badge on the tab
      if (activeTab === 'docket') {
        const qData = await api.listCases({
          department: effectiveDept,
          tab: 'quarantine',
        });
        setQuarantineCount(qData.length);
      } else {
        setQuarantineCount(data.length);
      }
    } catch (err) {
      console.error('Failed to fetch cases', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCases();
  }, [statusFilter, severityFilter, departmentFilter, activeTab]);

  useEffect(() => {
    if (!loading && cases.length > 0 && pendingOpenRef.current?.openFirst) {
      const req = pendingOpenRef.current;
      pendingOpenRef.current = null;
      const candidate = req.preferUnresolved
        ? (cases.find((c) => c.case_status !== 'RESOLVED' && c.case_status !== 'DISMISSED' && c.case_status !== 'QUARANTINED') || cases[0])
        : cases[0];
      if (req.dossierTab) setInitialDossierTab(req.dossierTab);
      if (req.subTab) setInitialRestorativeSubTab(req.subTab);
      if (candidate) setSelectedCaseId(candidate.case_id);
    }
  }, [loading, cases]);

  useEffect(() => {
    const onTourCmd = (ev: Event) => {
      const detail = (ev as CustomEvent).detail || {};
      if (detail.action === 'queue-state') {
        if (detail.resetFilters) {
          setSearchQuery('');
          setStatusFilter('ALL');
          setSeverityFilter('ALL');
          setDismissAlert(false);
        }
        if (detail.tab && detail.tab !== activeTab) {
          setActiveTab(detail.tab);
        }
        if (detail.closeModal) {
          setSelectedCaseId(null);
          pendingOpenRef.current = null;
        }
        if (detail.openFirstCase) {
          if (detail.dossierTab) setInitialDossierTab(detail.dossierTab);
          if (detail.subTab) setInitialRestorativeSubTab(detail.subTab);
          if (!loading && cases.length > 0 && (!detail.tab || detail.tab === activeTab)) {
            const candidate = detail.preferUnresolved
              ? (cases.find((c) => c.case_status !== 'RESOLVED' && c.case_status !== 'DISMISSED' && c.case_status !== 'QUARANTINED') || cases[0])
              : cases[0];
            if (candidate) {
              setSelectedCaseId(candidate.case_id);
              setTimeout(() => {
                window.dispatchEvent(new CustomEvent('bravespace:tour-cmd', {
                  detail: { action: 'dossier-tab', tab: detail.dossierTab || 'overview', subTab: detail.subTab || 'preconf' }
                }));
              }, 80);
            }
          } else {
            pendingOpenRef.current = {
              openFirst: true,
              preferUnresolved: detail.preferUnresolved,
              dossierTab: detail.dossierTab || 'overview',
              subTab: detail.subTab || 'preconf',
            };
          }
        }
      }
    };
    window.addEventListener('bravespace:tour-cmd', onTourCmd);
    return () => window.removeEventListener('bravespace:tour-cmd', onTourCmd);
  }, [activeTab, loading, cases]);

  // Client-side search filtering
  const filteredCases = cases.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.anonymous_token.toLowerCase().includes(q) ||
      (c.title && c.title.toLowerCase().includes(q)) ||
      c.bullying_type.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q)
    );
  });

  // Calculate clean stats (strictly excluding Quarantined items from active metrics)
  const totalCount = cases.length;
  const criticalCount = cases.filter((c) => (c.severity_level === 'Critical' || c.threat_score >= 80) && c.case_status !== 'QUARANTINED').length;
  const activeCount = cases.filter((c) => c.case_status !== 'RESOLVED' && c.case_status !== 'DISMISSED' && c.case_status !== 'QUARANTINED').length;
  const resolvedCount = cases.filter((c) => c.case_status === 'RESOLVED').length;
  const criticalIncident = cases.find((c) => (c.severity_level === 'Critical' || c.threat_score >= 80) && c.case_status !== 'RESOLVED' && c.case_status !== 'DISMISSED' && c.case_status !== 'QUARANTINED');

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">

      {/* Calm High-Priority Incident Banner (Non-Intrusive) */}
      {criticalIncident && !dismissAlert && (
        <div data-tour="priority-banner" className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition-all">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
            <div>
              <div className="font-semibold text-rose-900 dark:text-rose-200 flex items-center gap-2">
                <span>Priority Incident Awaiting Review:</span>
                <span className="font-mono font-bold">{criticalIncident.anonymous_token}</span>
                <span className="text-[11px] text-rose-600 dark:text-rose-400">({criticalIncident.bullying_type} Bullying)</span>
              </div>
              <p className="text-rose-700 dark:text-rose-300 text-[11px] mt-0.5">
                Threat score {criticalIncident.threat_score}/100. Expedited counselor intake recommended under RA 10627.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              onClick={() => setSelectedCaseId(criticalIncident.case_id)}
              className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-medium text-xs transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Eye className="w-3.5 h-3.5" /> Open File
            </button>
            <button
              onClick={() => setDismissAlert(true)}
              className="p-1.5 rounded-lg text-rose-400 hover:text-rose-600 dark:hover:text-rose-200 transition-colors"
              title="Dismiss banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div data-tour="case-queue-header" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-sky-600 dark:text-sky-400 uppercase tracking-wider">
              {isCounselor
                ? (currentUser?.department === 'K12_BasicEd'
                  ? 'DepEd Child Protection Committee (K-12 Desk)'
                  : 'College Office of Student Affairs (Restorative Desk)')
                : 'University System Administration Desk'}
            </span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            Incident Docket & Restorative Justice
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {isCounselor
              ? (currentUser?.department === 'K12_BasicEd'
                ? 'Active K-12 Basic Education incidents, Child Protection Committee intake & restorative circles.'
                : 'Active Tertiary & College student affairs cases, restorative mediation & conduct compliance.')
              : 'Confidential university-wide intake, AI triage classifications, and restorative resolution oversight.'}
          </p>
        </div>

        <button
          onClick={fetchCases}
          className="px-3.5 py-2 rounded-xl neu-pill text-slate-700 dark:text-slate-200 font-semibold text-xs transition-all flex items-center gap-2 self-start sm:self-center btn-tactile"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-sky-500 ${loading ? 'animate-spin' : ''}`} />
          Refresh Docket
        </button>
      </div>

      {/* Clean KPI Cards Grid */}
      <div data-tour="case-queue-kpis" className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl liquid-glass space-y-1 pro-card-interactive">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Total Incidents</span>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {totalCount}
          </div>
          <span className="text-[11px] text-slate-400 block">Logged cases</span>
        </div>

        <div className="p-4 rounded-2xl liquid-glass space-y-1 pro-card-interactive">
          <span className="text-xs text-rose-600 dark:text-rose-400 font-medium flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> High Priority
          </span>
          <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">
            {criticalCount}
          </div>
          <span className="text-[11px] text-slate-400 block">Threat &ge; 80 / Critical</span>
        </div>

        <div className="p-4 rounded-2xl liquid-glass space-y-1 pro-card-interactive">
          <span className="text-xs text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Active Restorative
          </span>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {activeCount}
          </div>
          <span className="text-[11px] text-slate-400 block">Pre-conference / Circle</span>
        </div>

        <div className="p-4 rounded-2xl liquid-glass space-y-1 pro-card-interactive">
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Resolved
          </span>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {resolvedCount}
          </div>
          <span className="text-[11px] text-slate-400 block">Compact fulfilled</span>
        </div>
      </div>

      {/* Primary Intake Docket vs AI Spam Quarantine Tabs */}
      <div data-tour="quarantine-tab" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/70 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('docket')}
            className={`flex-1 sm:flex-none justify-center px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 sm:gap-2 btn-tactile whitespace-nowrap ${
              activeTab === 'docket'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'liquid-glass text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>Active Docket</span>
            {activeTab === 'docket' && (
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-white/20 text-white">
                {cases.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('quarantine')}
            className={`flex-1 sm:flex-none justify-center px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 sm:gap-2 btn-tactile whitespace-nowrap ${
              activeTab === 'quarantine'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'liquid-glass text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ShieldAlert className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'quarantine' ? 'text-white' : 'text-amber-500'}`} />
            <span>Spam Quarantine</span>
            {quarantineCount > 0 && (
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                activeTab === 'quarantine'
                  ? 'bg-white/20 text-white'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
              }`}>
                {quarantineCount}
              </span>
            )}
          </button>
        </div>

        <span className="text-[11px] text-slate-400">
          {activeTab === 'docket'
            ? 'Actionable student reports triaged by AI'
            : 'Low-credibility submissions isolated under DepEd Order 40 audit archive'}
        </span>
      </div>

      {/* Quarantine Informational Banner when on quarantine tab */}
      {activeTab === 'quarantine' && (
        <div data-tour="quarantine-banner" className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-3 shadow-sm animate-fade-in">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold text-sm block">AI Automated Quarantine Archive (Spam & Troll Isolation)</span>
            <p className="text-[12px] text-amber-800 dark:text-amber-300 leading-relaxed font-medium">
              Submissions with credibility scores below 30% (troll keywords, keyboard-mash nonsense, or internet stock photo evidence) are quarantined here automatically. This shields the active guidance docket from distraction while maintaining an immutable audit log under DepEd Order No. 40, s. 2012. Counselors can review or restore any submission if determined to be genuine.
            </p>
          </div>
        </div>
      )}

      {/* Clean Filter & Search Bar */}
      <div data-tour="case-filters" className="p-3 rounded-2xl liquid-glass flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Search by token, title, category, or keyword..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-sky-500"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <div className="flex items-center gap-2 flex-wrap text-xs">
          {isCounselor ? (
            <div className="px-3 py-2 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-xs font-semibold text-sky-700 dark:text-sky-300 flex items-center gap-1.5 shadow-sm">
              <School className="w-3.5 h-3.5 text-sky-500" />
              <span>
                {currentUser?.department === 'K12_BasicEd'
                  ? 'DepEd K-12 Basic Education'
                  : 'College OSA (Tertiary)'}
              </span>
            </div>
          ) : (
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-sky-500"
            >
              <option value="All">All Departments</option>
              <option value="K12_BasicEd">DepEd K-12</option>
              <option value="College_OSA">College OSA</option>
            </select>
          )}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-sky-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="PRE_CONFERENCE">Pre-Conference</option>
            <option value="MEDIATION_ACTIVE">Mediation Active</option>
            <option value="AGREEMENT_MONITORING">Agreement Monitoring</option>
            <option value="RESOLVED">Resolved</option>
            <option value="DISMISSED">Dismissed / False Report</option>
            <option value="QUARANTINED">Quarantined / Spam</option>
          </select>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-sky-500"
          >
            <option value="ALL">All Severities</option>
            <option value="Critical">Critical Threat</option>
            <option value="High">High Risk</option>
            <option value="Moderate">Moderate</option>
            <option value="Low">Low Risk</option>
          </select>
        </div>
      </div>

      {/* Case List Cards */}
      {loading ? (
        <div className="py-20 text-center text-xs text-slate-400 font-mono">
          <RefreshCw className="w-6 h-6 text-sky-500 animate-spin mx-auto mb-2" />
          Loading case docket...
        </div>
      ) : filteredCases.length === 0 ? (
        <div className="py-16 text-center rounded-xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 p-8 space-y-2">
          <Inbox className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <h4 className="font-semibold text-sm text-slate-800 dark:text-slate-200">No Incident Records Found</h4>
          <p className="text-xs text-slate-400">
            No incident reports match your current filter selections.
          </p>
        </div>
      ) : (
        <div data-tour="case-queue-list" className="space-y-3">
          {filteredCases.map((c) => {
            const accentBar =
              c.severity_level === 'Critical' || c.threat_score >= 80
                ? 'from-rose-500 to-pink-500'
                : c.severity_level === 'High' || c.threat_score >= 60
                ? 'from-amber-400 to-orange-500'
                : c.severity_level === 'Moderate'
                ? 'from-sky-400 to-indigo-500'
                : 'from-emerald-400 to-teal-500';

            return (
            <div
              key={c.case_id}
              onClick={() => setSelectedCaseId(c.case_id)}
              className="relative overflow-hidden p-4 sm:p-5 pl-5 sm:pl-6 rounded-3xl liquid-glass pro-card-interactive cursor-pointer active:translate-y-0 active:scale-[0.99] flex flex-col md:flex-row md:items-center justify-between gap-4 group"
            >
              {/* Luminous Left Severity Accent Strip */}
              <span
                aria-hidden="true"
                className={`absolute left-0 top-3 bottom-3 w-1.5 rounded-r-full bg-gradient-to-b ${accentBar}`}
              />

              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-[11px] text-slate-700 dark:text-slate-200 neu-pill px-2.5 py-0.5 rounded-full">
                    {c.anonymous_token}
                  </span>
                  <SeverityBadge severity={c.severity_level} threatScore={c.threat_score} size="sm" />
                  {c.credibility_score !== undefined && (
                    <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border font-bold ${c.credibility_score >= 75
                      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-400/35'
                      : c.credibility_score >= 50
                        ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-400/35'
                        : 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-400/35'
                      }`}>
                      {c.credibility_score}% Credibility
                    </span>
                  )}
                  <span className="text-[11px] text-slate-400 font-mono">
                    {new Date(c.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </span>
                </div>

                <h3 className="font-extrabold text-sm sm:text-[15px] text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors truncate">
                  {c.title || `${c.bullying_type} Bullying Incident`}
                </h3>

                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 flex-wrap">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{c.bullying_type}</span>
                  <span className="opacity-40">•</span>
                  <span>{c.location}</span>
                  <span className="opacity-40">•</span>
                  <span className="text-sky-600 dark:text-sky-400 font-semibold">{c.routed_department === 'K12_BasicEd' ? 'DepEd K-12' : 'College OSA'}</span>
                </div>
              </div>

              {/* Status and Action Arrow */}
              <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                {/* Quarantine Restore Action */}
                {c.case_status === 'QUARANTINED' && (
                  <button
                    type="button"
                    disabled={restoringCaseId === c.case_id}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRestoreCase(c.case_id);
                    }}
                    className="px-3 py-1.5 rounded-xl neu-pill text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 btn-tactile disabled:opacity-50 shrink-0"
                    title="Restore this report to active counselor docket"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{restoringCaseId === c.case_id ? 'Restoring...' : 'Restore'}</span>
                  </button>
                )}

                {/* Mid to Low Credibility Quick Dismiss Button */}
                {c.credibility_score !== undefined && c.credibility_score < 75 && c.case_status !== 'DISMISSED' && c.case_status !== 'RESOLVED' && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCaseToDismiss(c);
                      setDismissalReason(
                        c.credibility_score < 40
                          ? 'Prank / Troll Submission'
                          : 'Unsubstantiated / Inconclusive Findings'
                      );
                      setDismissalNotes(`Dismissed as low-credibility report (${c.credibility_score}% AI Credibility score).`);
                    }}
                    className="px-3 py-1.5 rounded-xl neu-pill text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-1.5 btn-tactile shrink-0"
                    title="Quick dismiss this mid/low credibility report"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                    <span>Dismiss</span>
                  </button>
                )}

                <span className={`text-[11px] font-mono font-bold px-3 py-1 rounded-full border ${c.case_status === 'RESOLVED'
                  ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-400/35'
                  : c.case_status === 'DISMISSED'
                    ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-400/35'
                    : c.case_status === 'QUARANTINED'
                    ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-400/45'
                    : c.case_status === 'AGREEMENT_MONITORING'
                      ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-400/35'
                      : 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-400/35'
                  }`}>
                  {c.case_status === 'QUARANTINED' ? 'QUARANTINED' : c.case_status.replace(/_/g, ' ')}
                </span>
                <div className="w-8 h-8 rounded-full neu-pill flex items-center justify-center text-slate-400 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* Case Detail Modal */}
      {selectedCaseId && (
        <CaseDetailModal
          caseId={selectedCaseId}
          isOpen={true}
          initialTab={initialDossierTab}
          initialRestorativeSubTab={initialRestorativeSubTab}
          onClose={() => {
            setSelectedCaseId(null);
            fetchCases();
          }}
        />
      )}

      {/* Quick Dismiss Confirmation Modal */}
      {caseToDismiss && createPortal(
        <div
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setCaseToDismiss(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 animate-modal-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                <ShieldAlert className="w-5 h-5" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Dismiss Report • {caseToDismiss.anonymous_token}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCaseToDismiss(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 space-y-1">
              <div className="flex items-center gap-2 font-bold">
                <span>AI Credibility Score: {caseToDismiss.credibility_score}%</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-200/70 dark:bg-rose-900 text-rose-900 dark:text-rose-200">
                  {caseToDismiss.authenticity_assessment || (caseToDismiss.credibility_score < 40 ? 'Suspected False' : 'Needs Verification')}
                </span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Dismissing will immediately archive this report from active counseling dockets as unsubstantiated or false.
              </p>
            </div>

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
                  placeholder="e.g. Reviewed narrative. Identified as troll text with zero corroborating details."
                  value={dismissalNotes}
                  onChange={(e) => setDismissalNotes(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-rose-500 resize-none leading-relaxed"
                />
              </div>

              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-[11px] text-slate-500 space-y-0.5">
                <span className="font-semibold block text-slate-700 dark:text-slate-300">Compliance Audit Notice</span>
                <p>An immutable log entry will be saved with your counselor identity and timestamp.</p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setCaseToDismiss(null)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={dismissing}
                onClick={handleQuickDismiss}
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
        </div>,
        document.body
      )}
    </div>
  );
};