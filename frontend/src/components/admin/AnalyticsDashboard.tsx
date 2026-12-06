import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { AnalyticsOverview } from '../../types';
import { ComplianceReportModal } from './ComplianceReportModal';
import {
  BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid
} from 'recharts';
import {
  Activity, Award, FileText, RefreshCw,
  AlertTriangle, Clock, ShieldCheck, BarChart3, PieChart as PieIcon, TrendingUp
} from 'lucide-react';

const SEVERITY_COLORS: Record<string, string> = {
  Critical: '#F43F5E',
  High: '#FB923C',
  Moderate: '#F59E0B',
  Low: '#10B981',
};

export const AnalyticsDashboard: React.FC = () => {
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDept, setSelectedDept] = useState<string>('All');
  const [showComplianceModal, setShowComplianceModal] = useState(false);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const data = await api.getAnalytics(selectedDept);
      setAnalytics(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [selectedDept]);

  useEffect(() => {
    const onTourCmd = (ev: Event) => {
      const detail = (ev as CustomEvent).detail || {};
      if (detail.action === 'compliance-modal') {
        setShowComplianceModal(!!detail.open);
      }
    };
    window.addEventListener('bravespace:tour-cmd', onTourCmd);
    return () => window.removeEventListener('bravespace:tour-cmd', onTourCmd);
  }, []);

  if (loading || !analytics) {
    return (
      <div className="py-24 text-center text-xs font-mono text-slate-500 dark:text-slate-400 animate-fade-in">
        <div className="w-12 h-12 rounded-2xl liquid-glass flex items-center justify-center mx-auto mb-3">
          <RefreshCw className="w-5 h-5 text-sky-500 animate-spin" />
        </div>
        Aggregating campus safety telemetry...
      </div>
    );
  }

  const severityData = Object.entries(analytics.severity_distribution || {}).map(([key, val]) => ({
    name: key,
    value: val,
    color: SEVERITY_COLORS[key] || '#38BDF8',
  }));

  const totalSeverityCount = severityData.reduce((acc, item) => acc + item.value, 0);

  const typologyData = Object.entries(analytics.bullying_type_distribution || {}).map(([key, val]) => ({
    name: key,
    count: val,
  }));

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in max-w-6xl mx-auto pb-8">
      {/* Liquid Glass Hero Control Header */}
      <div data-tour="analytics-header" className="relative overflow-hidden p-5 sm:p-6 rounded-3xl liquid-glass flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 w-56 h-56 rounded-full bg-gradient-to-br from-sky-400/20 via-indigo-400/15 to-cyan-300/10 blur-3xl"
        />
        <div className="relative z-10 flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-sky-500/25 shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-sky-600 dark:text-sky-400 uppercase tracking-widest">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Executive Telemetry & DepEd Oversight
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
              Safety Telemetry & Restorative Metrics
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Live campus trends, reconciliation outcomes, and RA 10627 SLA indicators.
            </p>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          {/* Neumorphic Department Segmented Filter */}
          <div className="flex items-center gap-1 p-1 rounded-2xl neu-inset text-xs font-semibold">
            {['All', 'K12_BasicEd', 'College_OSA'].map((dept) => (
              <button
                key={dept}
                onClick={() => setSelectedDept(dept)}
                className={`px-3 py-1.5 rounded-xl transition-all duration-200 btn-tactile whitespace-nowrap ${
                  selectedDept === dept
                    ? 'neu-pill text-sky-600 dark:text-sky-300 font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {dept === 'All' ? 'All Campuses' : dept === 'K12_BasicEd' ? 'DepEd K-12' : 'College OSA'}
              </button>
            ))}
          </div>

          <button
            data-tour="generate-pdf-btn"
            onClick={() => setShowComplianceModal(true)}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-lg shadow-sky-500/25 btn-tactile"
          >
            <FileText className="w-3.5 h-3.5" /> Generate Report PDF
          </button>
        </div>
      </div>

      {/* 5 Luminous Liquid Glass KPI Cards */}
      <div data-tour="analytics-kpis" className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="p-4 sm:p-5 rounded-3xl liquid-glass space-y-2 transition-all duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Reports</span>
            <div className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-sky-500">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">
            {analytics.total_reports}
          </div>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
            Verified incidents logged
          </span>
        </div>

        <div className="p-4 sm:p-5 rounded-3xl liquid-glass border-emerald-400/35 space-y-2 transition-all duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">RJ Success Rate</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums tracking-tight">
            {analytics.restorative_success_rate}%
          </div>
          <span className="text-[11px] font-medium text-emerald-700/80 dark:text-emerald-300/80 block">
            Reconciliation pacts met
          </span>
        </div>

        <div className="p-4 sm:p-5 rounded-3xl liquid-glass space-y-2 transition-all duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Active Cases</span>
            <div className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-indigo-500">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">
            {analytics.active_cases}
          </div>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
            In guidance & circles
          </span>
        </div>

        <div className="p-4 sm:p-5 rounded-3xl liquid-glass space-y-2 transition-all duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Avg Intake SLA</span>
            <div className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-cyan-500">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">
            {analytics.avg_response_hours}h
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
            ✓ &lt; 4h DepEd SLA
          </span>
        </div>

        <div className="p-4 sm:p-5 rounded-3xl liquid-glass border-rose-400/35 col-span-2 lg:col-span-1 space-y-2 transition-all duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">High Threat</span>
            <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-rose-600 dark:text-rose-400 tabular-nums tracking-tight">
            {analytics.critical_alerts_count}
          </div>
          <span className="text-[11px] font-medium text-rose-700/80 dark:text-rose-300/80 block">
            Immediate priority queue
          </span>
        </div>
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Monthly Intake Volume vs. Closures (Gradient AreaChart) */}
        <div className="lg:col-span-2 p-5 sm:p-6 rounded-3xl liquid-glass space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/40 dark:border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl neu-pill flex items-center justify-center text-sky-500 shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white leading-tight">
                  Monthly Intake vs. Restorative Closures
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Reports received compared against completed reconciliation compacts
                </p>
              </div>
            </div>
            <span className="text-[11px] font-mono font-bold px-3 py-1 rounded-full neu-pill text-slate-700 dark:text-slate-200">
              6-Month View
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.monthly_trends} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="reportsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="resolvedFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.30} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                <XAxis dataKey="month" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.90)',
                    backdropFilter: 'blur(12px)',
                    borderColor: 'rgba(148, 163, 184, 0.25)',
                    borderRadius: '16px',
                    fontSize: '12px',
                    color: '#FFFFFF',
                    boxShadow: '0 12px 32px rgba(15, 23, 42, 0.35)',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Area
                  type="monotone"
                  dataKey="reports"
                  name="Reports Received"
                  stroke="#0284C7"
                  strokeWidth={2.5}
                  fill="url(#reportsFill)"
                  dot={{ r: 3.5, fill: '#0284C7', strokeWidth: 2, stroke: '#ffffff' }}
                  activeDot={{ r: 5.5 }}
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Cases Resolved"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  fill="url(#resolvedFill)"
                  dot={{ r: 3.5, fill: '#10B981', strokeWidth: 2, stroke: '#ffffff' }}
                  activeDot={{ r: 5.5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Severity Distribution Donut Chart */}
        <div className="p-5 sm:p-6 rounded-3xl liquid-glass space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-white/40 dark:border-white/10">
            <div className="w-9 h-9 rounded-2xl neu-pill flex items-center justify-center text-indigo-500 shrink-0">
              <PieIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white leading-tight">
                Severity Distribution
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Risk breakdown by AI triage index
              </p>
            </div>
          </div>

          <div className="relative h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={4}
                  cornerRadius={6}
                  dataKey="value"
                  stroke="none"
                >
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.90)',
                    backdropFilter: 'blur(12px)',
                    borderColor: 'rgba(148, 163, 184, 0.25)',
                    borderRadius: '14px',
                    fontSize: '12px',
                    color: '#FFFFFF',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center Total Readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums leading-none">
                {totalSeverityCount}
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-1">
                Cases
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {severityData.map((item) => (
              <div key={item.name} className="flex items-center gap-2 px-3 py-2 rounded-2xl neu-card">
                <span className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm" style={{ backgroundColor: item.color }} />
                <span className="text-slate-700 dark:text-slate-300 font-semibold text-xs truncate">{item.name}</span>
                <span className="font-mono font-extrabold text-slate-900 dark:text-white ml-auto">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Typology Distribution Bar Chart */}
      <div className="p-5 sm:p-6 rounded-3xl liquid-glass space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-white/40 dark:border-white/10">
          <div className="w-9 h-9 rounded-2xl neu-pill flex items-center justify-center text-sky-500 shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white leading-tight">
              Bullying Typology Breakdown (DepEd RA 10627)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Incidents classified under Philippine Anti-Bullying Act & Safe Spaces Act categories
            </p>
          </div>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={typologyData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="typologyBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0EA5E9" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#6366F1" stopOpacity={0.85} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
              <XAxis dataKey="name" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip
                cursor={{ fill: 'rgba(14, 165, 233, 0.08)' }}
                contentStyle={{
                  backgroundColor: 'rgba(15, 23, 42, 0.90)',
                  backdropFilter: 'blur(12px)',
                  borderColor: 'rgba(148, 163, 184, 0.25)',
                  borderRadius: '14px',
                  fontSize: '12px',
                  color: '#FFFFFF',
                }}
              />
              <Bar dataKey="count" name="Incidents" fill="url(#typologyBar)" radius={[10, 10, 4, 4]} maxBarSize={54} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Compliance Modal */}
      <ComplianceReportModal
        isOpen={showComplianceModal}
        onClose={() => setShowComplianceModal(false)}
      />
    </div>
  );
};
