import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { AuditLog } from '../../types';
import { RefreshCw, Activity, Shield } from 'lucide-react';

const MODULE_OPTIONS = [
  { key: 'All', label: 'All Events' },
  { key: 'CASE_MANAGEMENT', label: 'Cases' },
  { key: 'RESTORATIVE_JUSTICE', label: 'Restorative' },
  { key: 'COMPLIANCE', label: 'Compliance' },
  { key: 'STAFF_MANAGEMENT', label: 'Staff' },
  { key: 'AUTH', label: 'Auth' },
];

const getActionTone = (action: string = '') => {
  const a = action.toUpperCase();
  if (a.includes('RESOLVE') || a.includes('CREATE') || a.includes('LOGIN') || a.includes('APPROVE')) {
    return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40';
  }
  if (a.includes('DISMISS') || a.includes('QUARANTINE') || a.includes('DEACTIVATE') || a.includes('FAIL')) {
    return 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/40';
  }
  if (a.includes('CSU') || a.includes('ALERT')) {
    return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/40';
  }
  return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/40';
};

export const AuditLogViewer: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [moduleFilter, setModuleFilter] = useState<string>('All');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const data = await api.getAuditLogs(moduleFilter);
      setLogs(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [moduleFilter]);

  return (
    <div data-tour="admin-audit" className="space-y-5 sm:space-y-6 animate-fade-in max-w-6xl mx-auto pb-8">
      {/* Liquid Glass Header */}
      <div className="relative overflow-hidden p-5 sm:p-6 rounded-3xl liquid-glass space-y-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 w-52 h-52 rounded-full bg-gradient-to-br from-indigo-400/20 via-sky-400/15 to-cyan-300/10 blur-3xl"
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white flex items-center justify-center shadow-lg shadow-sky-500/25 shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-sky-600 dark:text-sky-400 uppercase tracking-widest">
                <Shield className="w-3 h-3" /> RA 10173 Immutable Ledger
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                Security & Compliance Audit Log
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Tamper-evident trail of case actions, logins, restorative milestones, and exports.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
            <span className="px-3 py-1.5 rounded-full neu-pill font-mono text-xs font-bold text-slate-700 dark:text-slate-200">
              {logs.length} Events
            </span>
            <button
              onClick={fetchLogs}
              className="w-9 h-9 rounded-xl neu-pill flex items-center justify-center text-sky-600 dark:text-sky-400 transition-colors btn-tactile"
              title="Refresh Audit Logs"
              aria-label="Refresh Audit Logs"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Neumorphic Module Filter Pill Strip */}
        <div className="relative z-10 flex items-center gap-1 p-1 rounded-2xl neu-inset text-xs font-semibold overflow-x-auto no-scrollbar">
          {MODULE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setModuleFilter(opt.key)}
              className={`px-3.5 py-1.5 rounded-xl transition-all whitespace-nowrap btn-tactile ${
                moduleFilter === opt.key
                  ? 'neu-pill text-sky-600 dark:text-sky-300 font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Audit Trail Content */}
      {loading ? (
        <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400 font-mono">
          <div className="w-12 h-12 rounded-2xl liquid-glass flex items-center justify-center mx-auto mb-3">
            <RefreshCw className="w-5 h-5 text-sky-500 animate-spin" />
          </div>
          Loading audit records...
        </div>
      ) : logs.length === 0 ? (
        <div className="p-12 rounded-3xl liquid-glass text-center text-xs text-slate-500 dark:text-slate-400 font-medium">
          No audit events recorded for this module filter yet.
        </div>
      ) : (
        <>
          {/* Mobile Liquid Glass Timeline Cards */}
          <div className="space-y-3 sm:hidden">
            {logs.map((log) => (
              <div key={log.log_id} className="p-4 rounded-3xl liquid-glass space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${getActionTone(log.action)}`}>
                    {log.action}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    {new Date(log.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </span>
                </div>
                <p className="text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
                  {log.details || 'System operation recorded.'}
                </p>
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1.5 border-t border-white/40 dark:border-white/10 font-mono">
                  <span className="truncate">{log.user_email || 'System'}</span>
                  <span className="shrink-0">{log.module}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Frosted Liquid Glass Table */}
          <div className="hidden sm:block rounded-3xl liquid-glass overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/40 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400 uppercase font-bold text-[10px] tracking-widest border-b border-white/50 dark:border-white/10">
                  <tr>
                    <th className="px-5 py-4">Timestamp</th>
                    <th className="px-5 py-4">Actor</th>
                    <th className="px-5 py-4">Action</th>
                    <th className="px-5 py-4">Module</th>
                    <th className="px-5 py-4">IP</th>
                    <th className="px-5 py-4">Event Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/40 dark:divide-white/10">
                  {logs.map((log) => (
                    <tr key={log.log_id} className="hover:bg-white/40 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-5 py-3.5 text-slate-500 dark:text-slate-400 whitespace-nowrap font-mono text-[11px]">
                        {new Date(log.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'medium' })}
                      </td>

                      <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {log.user_email || 'System'}
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${getActionTone(log.action)}`}>
                          {log.action}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded-full neu-pill text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                          {log.module.replace(/_/g, ' ')}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-slate-500 dark:text-slate-400 font-mono text-[11px] whitespace-nowrap">
                        {log.ip_address}
                      </td>

                      <td className="px-5 py-3.5 text-slate-700 dark:text-slate-300 max-w-sm truncate font-medium">
                        {log.details || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
