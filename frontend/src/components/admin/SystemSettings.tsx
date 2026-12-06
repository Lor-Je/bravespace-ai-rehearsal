import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { SystemSettings as SystemSettingsType } from '../../types';
import {
  Calendar, Bell, Sliders, Save, CheckCircle2,
  AlertCircle, RefreshCw, Tag, Clock, Sparkles, Plus, X
} from 'lucide-react';

export const SystemSettings: React.FC = () => {
  const [settings, setSettings] = useState<SystemSettingsType>({
    academic_year: 'SY 2025-2026',
    academic_term: '1st Semester',
    calendar_start_date: '2025-08-15',
    calendar_end_date: '2026-06-30',
    critical_alert_notifications: true,
    counselor_email_alerts: true,
    sms_hotline_relay: false,
    sla_response_threshold_hours: 4,
    department_tags: ['K12_BasicEd', 'College_OSA', 'Senior_High', 'Maritime_College'],
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newTag, setNewTag] = useState('');

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const data = await api.getSystemSettings();
      setSettings(data);
    } catch (err: any) {
      console.error('Failed to load settings', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const updated = await api.updateSystemSettings(settings);
      setSettings(updated);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3500);
    } catch (err: any) {
      setError(err.message || 'Failed to update system settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddTag = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ('key' in e && e.key !== 'Enter') return;
    e.preventDefault();
    if (!newTag.trim()) return;
    if (!settings.department_tags.includes(newTag.trim())) {
      setSettings({
        ...settings,
        department_tags: [...settings.department_tags, newTag.trim()],
      });
    }
    setNewTag('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setSettings({
      ...settings,
      department_tags: settings.department_tags.filter((t) => t !== tagToRemove),
    });
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-xs text-slate-500 dark:text-slate-400 font-mono">
        <div className="w-12 h-12 rounded-2xl liquid-glass flex items-center justify-center mx-auto mb-3">
          <RefreshCw className="w-5 h-5 text-sky-500 animate-spin" />
        </div>
        Loading institutional settings...
      </div>
    );
  }

  return (
    <div data-tour="admin-settings" className="space-y-5 sm:space-y-6 animate-fade-in max-w-4xl mx-auto pb-8">
      {/* Liquid Glass Header */}
      <div className="relative overflow-hidden p-5 sm:p-6 rounded-3xl liquid-glass flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 w-52 h-52 rounded-full bg-gradient-to-br from-sky-400/20 via-indigo-400/15 to-emerald-300/10 blur-3xl"
        />
        <div className="relative z-10 flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-sky-500/25 shrink-0">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold text-sky-600 dark:text-sky-400 uppercase tracking-widest">
              Campus Governance Controls
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
              Institutional Configuration
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Academic calendar, intake SLA thresholds, routing units, and Gemini AI parameters.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchSettings}
          className="relative z-10 px-4 py-2 rounded-2xl neu-pill text-slate-700 dark:text-slate-200 text-xs font-bold transition-all flex items-center gap-1.5 self-start sm:self-center btn-tactile"
        >
          <RefreshCw className="w-3.5 h-3.5 text-sky-500" />
          Reset
        </button>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-2xl liquid-glass border-emerald-400/60 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2.5 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>System configuration updated and logged to the audit trail.</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl liquid-glass border-rose-400/60 text-rose-800 dark:text-rose-200 text-xs font-bold flex items-center gap-2.5 animate-fade-in">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        {/* Section 1: Academic Schedule */}
        <div className="p-5 sm:p-6 rounded-3xl liquid-glass space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-white/40 dark:border-white/10">
            <div className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-sky-500">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-tight">
                School Calendar & Term
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Active reporting window for compliance PDF exports
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Current Academic Year
              </label>
              <input
                type="text"
                value={settings.academic_year}
                onChange={(e) => setSettings({ ...settings, academic_year: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                placeholder="e.g. SY 2025-2026"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Current Term
              </label>
              <select
                value={settings.academic_term}
                onChange={(e) => setSettings({ ...settings, academic_term: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/60 dark:bg-slate-900/60 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/50"
              >
                <option value="1st Semester">1st Semester</option>
                <option value="2nd Semester">2nd Semester</option>
                <option value="Summer Term">Summer Term</option>
                <option value="Quarter 1 (Basic Ed)">Quarter 1 (Basic Ed)</option>
                <option value="Quarter 2 (Basic Ed)">Quarter 2 (Basic Ed)</option>
                <option value="Quarter 3 (Basic Ed)">Quarter 3 (Basic Ed)</option>
                <option value="Quarter 4 (Basic Ed)">Quarter 4 (Basic Ed)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Term Start Date
              </label>
              <input
                type="date"
                value={settings.calendar_start_date}
                onChange={(e) => setSettings({ ...settings, calendar_start_date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Term Conclusion Date
              </label>
              <input
                type="date"
                value={settings.calendar_end_date}
                onChange={(e) => setSettings({ ...settings, calendar_end_date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/50"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Notifications & SLA */}
        <div className="p-5 sm:p-6 rounded-3xl liquid-glass space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-white/40 dark:border-white/10">
            <div className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-indigo-500">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-tight">
                Alerts & Intake Response SLA
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Real-time escalation alerts and DepEd intake timing rules
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              {/* Sliding Switch 1 */}
              <button
                type="button"
                onClick={() =>
                  setSettings({
                    ...settings,
                    critical_alert_notifications: !settings.critical_alert_notifications,
                  })
                }
                className="w-full text-left flex items-center justify-between gap-3 p-3.5 rounded-2xl neu-card btn-tactile"
              >
                <div>
                  <span className="font-bold text-xs text-slate-900 dark:text-white block">
                    Priority In-App Banners
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Highlight critical threat cases immediately
                  </span>
                </div>
                <span
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-300 ${
                    settings.critical_alert_notifications
                      ? 'bg-gradient-to-r from-sky-500 to-indigo-600'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-300 ${
                      settings.critical_alert_notifications ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </span>
              </button>

              {/* Sliding Switch 2 */}
              <button
                type="button"
                onClick={() =>
                  setSettings({
                    ...settings,
                    counselor_email_alerts: !settings.counselor_email_alerts,
                  })
                }
                className="w-full text-left flex items-center justify-between gap-3 p-3.5 rounded-2xl neu-card btn-tactile"
              >
                <div>
                  <span className="font-bold text-xs text-slate-900 dark:text-white block">
                    Counselor Email Alerts
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Notify CPC & OSA leads on new case routing
                  </span>
                </div>
                <span
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-300 ${
                    settings.counselor_email_alerts
                      ? 'bg-gradient-to-r from-sky-500 to-indigo-600'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-300 ${
                      settings.counselor_email_alerts ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </span>
              </button>
            </div>

            <div className="p-4 rounded-2xl neu-card flex flex-col justify-between space-y-2.5">
              <div>
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-sky-500" />
                  Target Intake SLA (Hours)
                </label>
                <input
                  type="number"
                  min={1}
                  max={48}
                  value={settings.sla_response_threshold_hours}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      sla_response_threshold_hours: parseInt(e.target.value) || 4,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                  required
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                DepEd Order No. 40 recommends initial counselor intake within 4 to 24 hours.
              </p>
            </div>
          </div>
        </div>

        {/* Section 3: Department Tags */}
        <div className="p-5 sm:p-6 rounded-3xl liquid-glass space-y-3.5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-white/40 dark:border-white/10">
            <div className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-cyan-500">
              <Tag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-tight">
                Department Routing Units
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Jurisdiction tags used for automated triage assignment
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {settings.department_tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1.5 rounded-full neu-pill text-slate-800 dark:text-slate-200 text-xs font-mono font-bold flex items-center gap-1.5"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="w-4 h-4 rounded-full hover:bg-rose-500/15 text-slate-400 hover:text-rose-500 flex items-center justify-center transition-colors"
                  aria-label={`Remove ${tag}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex gap-2 max-w-sm pt-1">
            <input
              type="text"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={handleAddTag}
              placeholder="Add unit tag (e.g. SHS_Guidance)..."
              className="flex-1 px-3.5 py-2 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
            />
            <button
              type="button"
              onClick={handleAddTag}
              className="px-3.5 py-2 rounded-xl neu-pill text-sky-700 dark:text-sky-300 text-xs font-bold transition-all flex items-center gap-1 btn-tactile"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </div>

        {/* Section 4: AI Engine Configuration */}
        <div className="p-5 sm:p-6 rounded-3xl liquid-glass space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/40 dark:border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-sm">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-tight">
                  Google Gemini Vision & Triage AI
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Multimodal NLP severity scoring, authenticity & reverse forensics
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-3 py-1 rounded-full border ${
                settings.gemini_api_key
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
                  : 'neu-pill text-slate-600 dark:text-slate-300 border-transparent'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${settings.gemini_api_key ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
              {settings.gemini_api_key ? 'Cloud Active' : 'Local Engine'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Google Gemini API Key
              </label>
              <input
                type="password"
                placeholder="AIzaSy..."
                value={settings.gemini_api_key || ''}
                onChange={(e) => setSettings({ ...settings, gemini_api_key: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                AI Model
              </label>
              <select
                value={settings.gemini_model || 'gemini-flash-lite-latest'}
                onChange={(e) => setSettings({ ...settings, gemini_model: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/60 dark:bg-slate-900/60 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/50"
              >
                <option value="gemini-flash-lite-latest">gemini-flash-lite-latest (Recommended • Fastest)</option>
                <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</option>
                <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite</option>
                <option value="gemini-3-flash-preview">gemini-3-flash-preview</option>
                <option value="gemini-flash-latest">gemini-flash-latest</option>
              </select>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs transition-all flex items-center gap-2 shadow-lg shadow-sky-500/25 disabled:opacity-50 btn-tactile"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Configuration
          </button>
        </div>
      </form>
    </div>
  );
};
