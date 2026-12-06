import React, { useState } from 'react';
import { api } from '../../api/client';
import { UserCheck, CheckCircle2, AlertCircle, Save, RefreshCw, ShieldCheck, Check } from 'lucide-react';

interface PreConferenceFormProps {
  caseId: number;
  initialData?: any;
  onSuccess: () => void;
}

export const PreConferenceForm: React.FC<PreConferenceFormProps> = ({
  caseId,
  initialData,
  onSuccess,
}) => {
  const [victimReadiness, setVictimReadiness] = useState<number>(initialData?.victim_readiness || 4);
  const [offenderAccountability, setOffenderAccountability] = useState<number>(initialData?.offender_accountability || 4);
  const [powerImbalanceSafe, setPowerImbalanceSafe] = useState<boolean>(initialData?.power_imbalance_safe ?? true);
  const [voluntaryConsent, setVoluntaryConsent] = useState<boolean>(initialData?.voluntary_consent ?? true);
  const [notes, setNotes] = useState<string>(
    initialData?.pre_conference_notes ||
      'Both parties assessed individually. Offender demonstrated remorse and willingness to repair harm.'
  );

  const [loading, setLoading] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isCleared = victimReadiness >= 3 && offenderAccountability >= 3 && powerImbalanceSafe && voluntaryConsent;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.submitPreConference(caseId, {
        victim_readiness: victimReadiness,
        offender_accountability: offenderAccountability,
        power_imbalance_safe: powerImbalanceSafe,
        voluntary_consent: voluntaryConsent,
        pre_conference_notes: notes.trim(),
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to save pre-conference assessment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 animate-tab-fade text-xs">
      {/* Header Banner */}
      <div className="p-4 sm:p-5 rounded-3xl liquid-glass flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white leading-tight">
              Pre-Conference Readiness
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Quick safety & consent check before holding a Peace Circle.
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-3 py-1 rounded-full border self-start sm:self-center shrink-0 ${
            isCleared
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/40'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${isCleared ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`} />
          {isCleared ? 'RJ Cleared' : 'Caution Required'}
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
          <span className="font-semibold">Pre-conference evaluation saved!</span>
        </div>
      )}

      {/* Rating Selectors (1-5) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="p-4 sm:p-5 rounded-3xl liquid-glass space-y-3">
          <div className="flex justify-between items-center gap-2">
            <div>
              <label className="font-bold text-slate-900 dark:text-white block">
                Victim Readiness
              </label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Emotional safety & willingness for dialogue
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full neu-pill font-mono font-extrabold text-sky-600 dark:text-sky-400 shrink-0">
              {victimReadiness}/5
            </span>
          </div>
          <div className="flex gap-2 p-1.5 rounded-2xl neu-inset">
            {[1, 2, 3, 4, 5].map((val) => (
              <button
                type="button"
                key={val}
                onClick={() => setVictimReadiness(val)}
                className={`flex-1 py-2 rounded-xl font-mono font-bold text-xs transition-all duration-200 btn-tactile ${
                  victimReadiness === val
                    ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md scale-[1.03]'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-3xl liquid-glass space-y-3">
          <div className="flex justify-between items-center gap-2">
            <div>
              <label className="font-bold text-slate-900 dark:text-white block">
                Offender Accountability
              </label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Remorse & willingness to repair harm
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full neu-pill font-mono font-extrabold text-sky-600 dark:text-sky-400 shrink-0">
              {offenderAccountability}/5
            </span>
          </div>
          <div className="flex gap-2 p-1.5 rounded-2xl neu-inset">
            {[1, 2, 3, 4, 5].map((val) => (
              <button
                type="button"
                key={val}
                onClick={() => setOffenderAccountability(val)}
                className={`flex-1 py-2 rounded-xl font-mono font-bold text-xs transition-all duration-200 btn-tactile ${
                  offenderAccountability === val
                    ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md scale-[1.03]'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Liquid Glass Safety Gate Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() => setPowerImbalanceSafe(!powerImbalanceSafe)}
          className={`text-left flex items-center gap-3 p-4 rounded-2xl transition-all duration-200 btn-tactile ${
            powerImbalanceSafe
              ? 'liquid-glass border-emerald-400/50 dark:border-emerald-500/40'
              : 'neu-card opacity-80'
          }`}
        >
          <span
            className={`w-6 h-6 rounded-xl flex items-center justify-center shrink-0 transition-all ${
              powerImbalanceSafe
                ? 'bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-sm'
                : 'neu-inset text-transparent'
            }`}
          >
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </span>
          <div className="min-w-0">
            <span className="font-bold text-slate-900 dark:text-white block">
              Power Imbalance Safe
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
              No intimidation prevents fair dialogue
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setVoluntaryConsent(!voluntaryConsent)}
          className={`text-left flex items-center gap-3 p-4 rounded-2xl transition-all duration-200 btn-tactile ${
            voluntaryConsent
              ? 'liquid-glass border-emerald-400/50 dark:border-emerald-500/40'
              : 'neu-card opacity-80'
          }`}
        >
          <span
            className={`w-6 h-6 rounded-xl flex items-center justify-center shrink-0 transition-all ${
              voluntaryConsent
                ? 'bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-sm'
                : 'neu-inset text-transparent'
            }`}
          >
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </span>
          <div className="min-w-0">
            <span className="font-bold text-slate-900 dark:text-white block">
              Voluntary Consent Confirmed
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
              Both parties freely agree to participate
            </span>
          </div>
        </button>
      </div>

      {/* Assessment Notes */}
      <div className="p-4 sm:p-5 rounded-3xl liquid-glass space-y-2.5">
        <label className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
          <ShieldCheck className="w-4 h-4 text-sky-500" />
          Counselor Assessment Notes
        </label>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full p-3.5 rounded-2xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400/50 leading-relaxed"
          placeholder="Enter brief pre-conference observations..."
        />
      </div>

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs transition-all flex items-center gap-2 shadow-lg shadow-sky-500/25 disabled:opacity-50 btn-tactile"
        >
          {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Save Pre-Conference
        </button>
      </div>
    </form>
  );
};
