import React, { useState } from 'react';
import { api } from '../../api/client';
import { HeartHandshake, CheckCircle2, AlertCircle, Save, Calendar, RefreshCw, Sparkles } from 'lucide-react';

interface MediationManagerProps {
  caseId: number;
  initialData?: any;
  onSuccess: () => void;
}

export const MediationManager: React.FC<MediationManagerProps> = ({
  caseId,
  initialData,
  onSuccess,
}) => {
  const [schedule, setSchedule] = useState<string>(
    initialData?.conference_schedule
      ? new Date(initialData.conference_schedule).toISOString().slice(0, 16)
      : new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 16)
  );
  const [outcome, setOutcome] = useState<string>(initialData?.session_outcome || 'CONSENSUS_REACHED');
  const [facilitatorNotes, setFacilitatorNotes] = useState<string>(
    initialData?.facilitator_notes ||
      'Facilitated 45-minute structured dialogue. Offender expressed sincere remorse and delivered an apology. Victim felt acknowledged and safe.'
  );
  const [agreementTerms, setAgreementTerms] = useState<string>(
    initialData?.agreement_terms ||
      '1. Mutual respect pact in common school areas.\n2. Written apology letter.\n3. 10 hours library community service.'
  );

  const [loading, setLoading] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.recordMediation(caseId, {
        conference_schedule: schedule ? new Date(schedule).toISOString() : new Date().toISOString(),
        session_outcome: outcome,
        facilitator_notes: facilitatorNotes.trim(),
        agreement_terms: agreementTerms.trim(),
        status: outcome === 'CONSENSUS_REACHED' ? 'COMPLETED' : 'SCHEDULED',
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to save mediation conference record.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 animate-tab-fade text-xs">
      {/* Header Banner */}
      <div className="p-4 sm:p-5 rounded-3xl liquid-glass flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white flex items-center justify-center shrink-0 shadow-md">
            <HeartHandshake className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white leading-tight">
              Peace Circle & Mediation
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Schedule facilitated dialogue and record mutual consensus terms.
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-3 py-1 rounded-full border self-start sm:self-center shrink-0 ${
            outcome === 'CONSENSUS_REACHED'
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
              : outcome === 'FAILED_ESCALATE'
              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/40'
              : 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/40'
          }`}
        >
          {outcome.replace(/_/g, ' ')}
        </span>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl liquid-glass border-rose-400/60 text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      {savedSuccess && (
        <div className="p-3.5 rounded-2xl liquid-glass border-emerald-400/60 text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span className="font-semibold">Peace Circle record saved!</span>
        </div>
      )}

      {/* Schedule & Outcome Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="p-4 rounded-2xl liquid-glass space-y-2">
          <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-sky-500" /> Conference Date & Time
          </label>
          <input
            type="datetime-local"
            value={schedule}
            onChange={(e) => setSchedule(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
          />
        </div>

        <div className="p-4 rounded-2xl liquid-glass space-y-2">
          <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> Session Outcome
          </label>
          <select
            value={outcome}
            onChange={(e) => setOutcome(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/60 dark:bg-slate-900/60 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
          >
            <option value="CONSENSUS_REACHED">Consensus Reached (Mutual Reconciliation)</option>
            <option value="INCOMPLETE_ADJOURNED">Incomplete / Adjourned for 2nd Session</option>
            <option value="FAILED_ESCALATE">Failed Consensus (Escalate to Disciplinary Board)</option>
          </select>
        </div>
      </div>

      {/* Notes & Terms */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="p-4 rounded-3xl liquid-glass space-y-2">
          <label className="block font-bold text-slate-800 dark:text-slate-200">
            Facilitator Dialogue Summary
          </label>
          <textarea
            rows={4}
            value={facilitatorNotes}
            onChange={(e) => setFacilitatorNotes(e.target.value)}
            className="w-full p-3.5 rounded-2xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/50 leading-relaxed"
          />
        </div>

        <div className="p-4 rounded-3xl liquid-glass space-y-2">
          <label className="block font-bold text-slate-800 dark:text-slate-200">
            Agreed Restitution Terms
          </label>
          <textarea
            rows={4}
            value={agreementTerms}
            onChange={(e) => setAgreementTerms(e.target.value)}
            className="w-full p-3.5 rounded-2xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/50 leading-relaxed"
          />
        </div>
      </div>

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs transition-all flex items-center gap-2 shadow-lg shadow-sky-500/25 disabled:opacity-50 btn-tactile"
        >
          {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Save Mediation Record
        </button>
      </div>
    </form>
  );
};
