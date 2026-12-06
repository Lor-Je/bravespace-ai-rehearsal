import React, { useState } from 'react';
import { api } from '../../api/client';
import { FileCheck, CheckCircle2, AlertCircle, Save, Clock, RefreshCw, Plus } from 'lucide-react';

interface AgreementTrackerProps {
  caseId: number;
  initialData?: any;
  onSuccess: () => void;
}

export const AgreementTracker: React.FC<AgreementTrackerProps> = ({
  caseId,
  initialData,
  onSuccess,
}) => {
  const [title, setTitle] = useState<string>(initialData?.title || 'Restorative Repair & Behavioral Compact');
  const [commitments, setCommitments] = useState<string>(
    initialData?.offender_commitments ||
      '1. Formal written reflection and apology delivered to guidance office.\n2. Respect personal and physical space in all school areas.\n3. Attend bi-weekly counseling monitoring.'
  );
  const [repairActions, setRepairActions] = useState<string>(
    initialData?.repair_actions ||
      '10 hours peer assistance in campus library & restorative community service.'
  );
  const [monitoringFreq, setMonitoringFreq] = useState<string>(initialData?.monitoring_frequency || 'Bi-weekly');
  const [targetDate, setTargetDate] = useState<string>(
    initialData?.target_completion_date
      ? new Date(initialData.target_completion_date).toISOString().slice(0, 10)
      : new Date(Date.now() + 86400000 * 21).toISOString().slice(0, 10)
  );
  const [complianceStatus, setComplianceStatus] = useState<string>(initialData?.compliance_status || 'IN_PROGRESS');
  const [checkInNotes, setCheckInNotes] = useState<string>(initialData?.check_in_notes || '');
  const [newCheckIn, setNewCheckIn] = useState<string>('');

  const [loading, setLoading] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.createAgreement(caseId, {
        title: title.trim(),
        offender_commitments: commitments.trim(),
        repair_actions: repairActions.trim(),
        monitoring_frequency: monitoringFreq,
        target_completion_date: targetDate ? new Date(targetDate).toISOString() : undefined,
        compliance_status: complianceStatus,
        check_in_notes: checkInNotes,
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to save Behavioral Repair Agreement.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCheckIn = () => {
    if (!newCheckIn.trim()) return;
    const dateStr = new Date().toISOString().slice(0, 10);
    const updated = (checkInNotes ? checkInNotes + '\n' : '') + `[${dateStr}] ${newCheckIn.trim()}`;
    setCheckInNotes(updated);
    setNewCheckIn('');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 animate-tab-fade text-xs">
      {/* Header Banner */}
      <div className="p-4 sm:p-5 rounded-3xl liquid-glass flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-md">
            <FileCheck className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white leading-tight">
              Behavioral Repair Compact
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Track restitution actions, check-in cadence, and compliance status.
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-3 py-1 rounded-full border self-start sm:self-center shrink-0 ${
            complianceStatus === 'FULFILLED'
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
              : complianceStatus === 'BREACHED'
              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/40'
              : 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/40'
          }`}
        >
          {complianceStatus.replace(/_/g, ' ')}
        </span>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl liquid-glass border-rose-400/60 text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      {savedSuccess && (
        <div className="p-3.5 rounded-2xl liquid-glass border-emerald-400/60 text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span className="font-semibold">Repair Compact updated!</span>
        </div>
      )}

      {/* Compact Title & Schedule Row */}
      <div className="p-4 sm:p-5 rounded-3xl liquid-glass space-y-3.5">
        <div>
          <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1.5">
            Agreement Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/50"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Monitoring Cadence
            </label>
            <select
              value={monitoringFreq}
              onChange={(e) => setMonitoringFreq(e.target.value)}
              className="w-full px-3 py-2 rounded-xl neu-inset bg-white/60 dark:bg-slate-900/60 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
            >
              <option value="Weekly">Weekly Check-in</option>
              <option value="Bi-weekly">Bi-weekly Check-in</option>
              <option value="Monthly">Monthly Check-in</option>
            </select>
          </div>

          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-sky-500" /> Target Completion
            </label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Compliance Status
            </label>
            <select
              value={complianceStatus}
              onChange={(e) => setComplianceStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl neu-inset bg-white/60 dark:bg-slate-900/60 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
            >
              <option value="IN_PROGRESS">In Progress (Active)</option>
              <option value="FULFILLED">Fulfilled (Satisfied)</option>
              <option value="BREACHED">Breached (Escalated)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Commitments & Repair Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="p-4 rounded-3xl liquid-glass space-y-2">
          <label className="block font-bold text-slate-800 dark:text-slate-200">
            Offender Behavioral Commitments
          </label>
          <textarea
            rows={3}
            value={commitments}
            onChange={(e) => setCommitments(e.target.value)}
            className="w-full p-3.5 rounded-2xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/50 leading-relaxed"
          />
        </div>

        <div className="p-4 rounded-3xl liquid-glass space-y-2">
          <label className="block font-bold text-slate-800 dark:text-slate-200">
            Restorative Repair Actions
          </label>
          <textarea
            rows={3}
            value={repairActions}
            onChange={(e) => setRepairActions(e.target.value)}
            className="w-full p-3.5 rounded-2xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/50 leading-relaxed"
          />
        </div>
      </div>

      {/* Monitoring Check-in Log */}
      <div className="p-4 sm:p-5 rounded-3xl liquid-glass space-y-3">
        <label className="block font-bold text-slate-800 dark:text-slate-200">
          Check-In Observation Log
        </label>

        {checkInNotes ? (
          <div className="p-3.5 rounded-2xl neu-inset bg-white/40 dark:bg-slate-900/40 font-mono text-[11px] text-slate-700 dark:text-slate-300 whitespace-pre-wrap max-h-32 overflow-y-auto leading-relaxed">
            {checkInNotes}
          </div>
        ) : (
          <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
            No check-in entries logged yet.
          </p>
        )}

        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Log a quick check-in observation..."
            value={newCheckIn}
            onChange={(e) => setNewCheckIn(e.target.value)}
            className="flex-1 px-3.5 py-2 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
          />
          <button
            type="button"
            onClick={handleAddCheckIn}
            disabled={!newCheckIn.trim()}
            className="px-3.5 py-2 rounded-xl neu-pill text-sky-700 dark:text-sky-300 font-bold transition-all disabled:opacity-40 flex items-center gap-1 btn-tactile"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
      </div>

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-xs transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/25 disabled:opacity-50 btn-tactile"
        >
          {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Save Repair Compact
        </button>
      </div>
    </form>
  );
};
