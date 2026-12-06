import React from 'react';
import { BraveSpaceLogo } from '../common/BraveSpaceLogo';
import {
  ShieldCheck, Sparkles, ArrowRight, Search, Lock, IdCard,
  EyeOff, ShieldAlert, HeartHandshake, FileCheck, Scale, CheckCircle2,
  ScanSearch, Layers, Cpu
} from 'lucide-react';

interface LandingPageProps {
  onStartReport: () => void;
  onTrackToken: () => void;
  onCounselorPortal: () => void;
  onEmergencyHotlines: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartReport,
  onTrackToken,
  onCounselorPortal,
  onEmergencyHotlines,
}) => {
  return (
    <div className="space-y-16 sm:space-y-24 pb-12 animate-fade-in">
      {/* ================= APPLE-INSPIRED HERO SECTION ================= */}
      <section data-tour="landing-hero" className="relative pt-4 sm:pt-10 text-center max-w-5xl mx-auto">
        {/* Official BraveSpace AI Floating Liquid Glass Emblem */}
        <div className="flex justify-center mb-6 animate-fade-in">
          <div className="p-3 sm:p-4 rounded-[2rem] liquid-glass animate-float-slow inline-flex items-center justify-center shadow-[0_20px_50px_-12px_rgba(14,165,233,0.28)]">
            <BraveSpaceLogo size={108} animated />
          </div>
        </div>

        {/* Floating Liquid Glass Eyebrow Pill */}
        <div className="inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-1.5 rounded-full liquid-glass text-[11px] sm:text-xs font-bold text-sky-700 dark:text-sky-300 mb-6 sm:mb-7 shadow-sm animate-slide-down max-w-full">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <span>UC Main Campus</span>
          <span className="opacity-40">•</span>
          <span>DepEd Order 40 &amp; RA 10627</span>
        </div>

        {/* Keynote Headline with Moving Liquid Gradient */}
        <h1 className="text-[38px] sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.06] text-slate-900 dark:text-white px-1">
          Speak safely.
          <br />
          <span className="apple-gradient-text">Heal together.</span>
        </h1>

        <p className="mt-6 text-base sm:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed font-medium">
          A verified, pseudonymous bullying reporting sanctuary powered by{' '}
          <strong className="text-slate-900 dark:text-white">Multimodal AI Forensics</strong>,{' '}
          <strong className="text-slate-900 dark:text-white">Spam Quarantine</strong>, and{' '}
          <strong className="text-slate-900 dark:text-white">Restorative Justice</strong>.
        </p>

        {/* Primary Tactile CTA Cluster */}
        <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            type="button"
            onClick={onStartReport}
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-bold text-sm sm:text-base shadow-[0_14px_34px_-6px_rgba(14,165,233,0.48)] flex items-center justify-center gap-2.5 btn-tactile"
          >
            <ShieldCheck className="w-5 h-5" />
            <span>File Protected Report</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTrackToken}
            className="w-full sm:w-auto px-7 py-4 rounded-2xl liquid-glass hover:border-sky-400/70 text-slate-800 dark:text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2.5 btn-tactile"
          >
            <Search className="w-4 h-4 text-sky-500" />
            <span>Track Case Token</span>
          </button>
        </div>

        <div className="mt-5 flex items-center justify-center gap-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={onCounselorPortal}
            className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
          >
            Counselor &amp; Admin Portal &rarr;
          </button>
          <span className="opacity-40">•</span>
          <button
            type="button"
            onClick={onEmergencyHotlines}
            className="text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1"
          >
            <HeartHandshake className="w-3.5 h-3.5" /> 24/7 Crisis Hotlines
          </button>
        </div>

        {/* ================= FLOATING LIQUID GLASS HERO SHOWCASE ================= */}
        <div className="mt-14 relative">
          {/* Subtle Glowing Curved SVG Underlay */}
          <svg
            className="absolute -inset-x-6 -top-8 w-[calc(100%+3rem)] h-40 pointer-events-none opacity-65 dark:opacity-45"
            viewBox="0 0 1200 160"
            fill="none"
          >
            <path
              d="M 0 120 Q 300 10, 600 85 T 1200 45"
              stroke="url(#heroCurveGrad)"
              strokeWidth="2.5"
              className="animate-curve-flow"
            />
            <defs>
              <linearGradient id="heroCurveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
                <stop offset="50%" stopColor="#6366F1" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>

          <div data-tour="landing-showcase" className="grid grid-cols-1 md:grid-cols-3 gap-5 text-left relative z-10">
            {/* Showcase Card 1 */}
            <div className="liquid-glass rounded-3xl p-6 pro-card-interactive space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-2xl neu-pill flex items-center justify-center text-sky-600 dark:text-sky-400">
                  <IdCard className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30">
                  3 / 3 Weekly Cap
                </span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                UC Main School ID Gate
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Strictly verifies <strong>UC Main Campus</strong> enrollment to block outsider trolls while keeping student identity shielded via anonymous tokens.
              </p>
            </div>

            {/* Showcase Card 2 */}
            <div className="liquid-glass rounded-3xl p-6 pro-card-interactive space-y-3 md:-translate-y-3">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-2xl neu-pill flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-400/30">
                  Gemini Vision + NLP
                </span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                3-Layer AI Forensics &amp; Triage
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Computes bilingual Cebuano/Tagalog threat scores, scans for stock photos or spoofed chats, and integrates 1-click Google Lens verification.
              </p>
            </div>

            {/* Showcase Card 3 */}
            <div className="liquid-glass rounded-3xl p-6 pro-card-interactive space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-2xl neu-pill flex items-center justify-center text-amber-600 dark:text-amber-400">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/30">
                  Auto-Quarantine
                </span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Zero Counselor Burden
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Low-credibility spam (&lt;30%) is automatically isolated into an audit-safe quarantine tab so counselors stay focused on real victims.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= NEUMORPHIC & LIQUID GLASS BENTO GRID ================= */}
      <section className="max-w-6xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <span className="text-xs font-mono font-bold uppercase tracking-widest text-sky-600 dark:text-sky-400">
            Engineered For Trust &amp; Compliance
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Every layer designed to protect students.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Large Bento 1 */}
          <div className="md:col-span-7 liquid-glass rounded-3xl p-7 pro-card-interactive flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="w-12 h-12 rounded-2xl neu-pill flex items-center justify-center text-sky-600 dark:text-sky-400">
                <EyeOff className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                EXIF Metadata Scrubbing &amp; Voluntary Disclosure
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Uploaded screenshots pass through our Pillow privacy engine—erasing GPS coordinates and camera hardware IDs. Victims chat anonymously first and only click <strong>Reveal Identity</strong> with a <em>Discreet Call-Slip</em> protocol when ready.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] font-mono font-bold">
              <span className="px-3 py-1 rounded-full neu-pill text-emerald-700 dark:text-emerald-300">✓ 0 GPS Retained</span>
              <span className="px-3 py-1 rounded-full neu-pill text-sky-700 dark:text-sky-300">✓ Token BSA-YYYY-XXXXX</span>
              <span className="px-3 py-1 rounded-full neu-pill text-purple-700 dark:text-purple-300">✓ Discreet Call-Slip</span>
            </div>
          </div>

          {/* Large Bento 2 */}
          <div className="md:col-span-5 neu-card rounded-3xl p-7 pro-card-interactive flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="w-12 h-12 rounded-2xl liquid-glass flex items-center justify-center text-rose-600 dark:text-rose-400">
                <ScanSearch className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Anti-Fabrication Forensics
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Combines legal perjury deterrence, stock-dimension profiling, Gemini watermark inspection, and 1-click Google Lens reverse search.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl neu-inset text-xs font-mono text-slate-600 dark:text-slate-300 flex items-center justify-between">
              <span>Stock / Fake Chat Cap</span>
              <span className="text-rose-600 dark:text-rose-400 font-extrabold">&le; 25% Credibility</span>
            </div>
          </div>

          {/* Bento 3 */}
          <div className="md:col-span-5 neu-card rounded-3xl p-7 pro-card-interactive space-y-3">
            <div className="w-12 h-12 rounded-2xl liquid-glass flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Layers className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Statutory Role Isolation
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              DepEd K-12 Child Protection counselors strictly see Basic Education cases while College OSA officers manage Tertiary student affairs—zero data leakage.
            </p>
          </div>

          {/* Bento 4 */}
          <div className="md:col-span-7 liquid-glass rounded-3xl p-7 pro-card-interactive flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="w-12 h-12 rounded-2xl neu-pill flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <FileCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Restorative Justice Pipeline &amp; 1-Click DepEd PDFs
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Guides counselors through Pre-Conference readiness gates, Peace Circles, and Behavioral Repair Compacts—then compiles audit-ready DepEd RA 10627 PDF registries in seconds.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[11px] font-bold">
              {['Pre-Conference', 'Peace Circle', 'Repair Compact', 'DepEd PDF'].map((stage, idx) => (
                <div key={stage} className="p-2 rounded-xl neu-pill text-slate-700 dark:text-slate-200">
                  <span className="text-sky-600 dark:text-sky-400 font-mono block text-[10px]">0{idx + 1}</span>
                  {stage}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================= STATUTORY COMPLIANCE PILLS ================= */}
      <section className="max-w-5xl mx-auto">
        <div className="liquid-glass rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
              <Scale className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Built for Philippine Educational Law
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aligned with national student protection &amp; privacy mandates.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs font-bold">
            {[
              'DepEd Order No. 40, s. 2012',
              'RA 10627 (Anti-Bullying)',
              'RA 11313 (Safe Spaces)',
              'RA 10173 (Data Privacy)',
            ].map((law) => (
              <span
                key={law}
                className="px-3.5 py-1.5 rounded-full neu-pill text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                {law}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
