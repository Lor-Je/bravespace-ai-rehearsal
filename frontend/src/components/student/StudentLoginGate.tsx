import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { User, WeeklyQuota, StudentLookupResult } from '../../types';
import {
  ShieldCheck, Lock, IdCard, AlertCircle, RefreshCw, GraduationCap,
  CheckCircle2, ArrowRight, ArrowLeft, EyeOff, Clock, KeyRound, Sparkles
} from 'lucide-react';

interface StudentLoginGateProps {
  onStudentLoginSuccess: (user: User, quota: WeeklyQuota) => void;
  onNavigateToTracker: () => void;
}

const DEMO_UC_MAIN_STUDENTS = [
  {
    id: '23850123',
    name: 'Andrea Mae Villanueva',
    info: 'BSIT 2nd Year - Sec B • Age 19',
    badge: 'First-Time Setup',
    tone: 'amber' as const,
  },
  {
    id: '23804800',
    name: 'Juan Dela Cruz',
    info: 'Grade 11 STEM - Curie • Age 17',
    badge: 'UC Main',
    tone: 'emerald' as const,
  },
  {
    id: '237842451',
    name: 'Maria Clara Reyes',
    info: 'BSIT 3rd Year - Sec A • Age 20',
    badge: 'UC Main',
    tone: 'emerald' as const,
  },
  {
    id: '24909999',
    name: 'Outsider Campus Test',
    info: 'UC Banilad — Tests HTTP 403 Block',
    badge: '403 Blocked',
    tone: 'rose' as const,
  },
];

export const StudentLoginGate: React.FC<StudentLoginGateProps> = ({
  onStudentLoginSuccess,
  onNavigateToTracker,
}) => {
  const [phase, setPhase] = useState<'lookup' | 'activate' | 'password'>('lookup');
  const [studentId, setStudentId] = useState('');
  const [matchedProfile, setMatchedProfile] = useState<StudentLookupResult | null>(null);

  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runLookup = async (idToLookup: string) => {
    const clean = idToLookup.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const profile = await api.studentLookup(clean);
      setMatchedProfile(profile);
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      if (profile.must_set_password) {
        setPhase('activate');
      } else {
        setPhase('password');
      }
    } catch (err: any) {
      setMatchedProfile(null);
      setPhase('lookup');
      setError(err.message || 'School ID verification failed. Please check your UC Main Campus School ID.');
    } finally {
      setLoading(false);
    }
  };

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runLookup(studentId);
  };

  const handleActivateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedProfile) return;
    if (newPassword.length < 8) {
      setError('Please choose a password with at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter carefully.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.studentActivate(matchedProfile.student_id_number, newPassword);
      onStudentLoginSuccess(res.user, res.weekly_quota);
    } catch (err: any) {
      setError(err.message || 'First-time activation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedProfile || !password.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.studentLogin(matchedProfile.student_id_number, password);
      onStudentLoginSuccess(res.user, res.weekly_quota);
    } catch (err: any) {
      setError(err.message || 'Invalid password for this UC Main School ID.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoClick = async (idNum: string, tone: 'amber' | 'emerald' | 'rose') => {
    setStudentId(idNum);
    setError(null);
    await runLookup(idNum);
    if (tone === 'emerald') {
      setPassword('StudentPass123!');
    }
  };

  const handleResetToLookup = () => {
    setPhase('lookup');
    setMatchedProfile(null);
    setPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError(null);
  };

  // Support Defense Walkthrough automation triggers seamlessly
  useEffect(() => {
    const onTourCmd = async (ev: Event) => {
      const detail = (ev as CustomEvent).detail || {};
      if (detail.action === 'fill-blocked-student') {
        setStudentId('24909999');
        await runLookup('24909999');
      } else if (detail.action === 'fill-valid-student') {
        handleResetToLookup();
        setStudentId(detail.studentId || '23850123');
      }
    };
    window.addEventListener('bravespace:tour-cmd', onTourCmd);
    return () => window.removeEventListener('bravespace:tour-cmd', onTourCmd);
  }, []);

  return (
    <div className="max-w-4xl mx-auto py-4 sm:py-6 animate-fade-in">
      <div data-tour="student-login-gate" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: LMS-Style 2-Step Verification & First-Time Activation Form */}
        <div data-tour="student-login-form" className="lg:col-span-7 liquid-glass rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-xs font-bold">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>University of Cebu - Main Campus LMS Sync</span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {phase === 'activate'
                ? 'First-Time Account Activation'
                : phase === 'password'
                ? 'Enter Student Password'
                : 'Student School ID Verification'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {phase === 'activate'
                ? 'Your UC Main Registrar credentials were found! Since this is your first login, create your personal password below to activate your account.'
                : phase === 'password'
                ? 'Your UC Main Campus School ID is verified. Enter your password to open the confidential reporting portal.'
                : 'Enter your official UC Main Campus School ID. Just like our university LMS, your student record is pre-loaded—first-time users will be prompted to create a password.'}
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200 animate-fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <span className="font-medium leading-relaxed">{error}</span>
            </div>
          )}

          {/* PHASE 1: SCHOOL ID LOOKUP */}
          {phase === 'lookup' && (
            <form onSubmit={handleLookupSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Official UC Main School ID Number
                </label>
                <div className="relative">
                  <IdCard className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    placeholder="e.g. 23804800, 237842451, or 23850123"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value.replace(/[^0-9]/g, ''))}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !studentId.trim()}
                className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 btn-tactile disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Checking UC Main Registrar Roster...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" /> Continue with School ID
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* PHASE 2A: FIRST-TIME LMS PASSWORD CREATION */}
          {phase === 'activate' && matchedProfile && (
            <form onSubmit={handleActivateSubmit} className="space-y-4 animate-fade-in">
              {/* Pre-Loaded Registrar Credential Card */}
              <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-800 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-extrabold text-amber-800 dark:text-amber-300">
                    <Sparkles className="w-3.5 h-3.5" /> Registrar Record Found • First-Time Login
                  </span>
                  <button
                    type="button"
                    onClick={handleResetToLookup}
                    className="text-[11px] font-bold text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3 h-3" /> Change ID
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 text-slate-800 dark:text-slate-100">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Student Name</span>
                    <span className="font-bold">{matchedProfile.first_name} {matchedProfile.last_name}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">School ID &amp; Age</span>
                    <span className="font-mono font-bold text-sky-700 dark:text-sky-300">
                      {matchedProfile.student_id_number}
                    </span>
                    {matchedProfile.age ? <span className="text-slate-600 dark:text-slate-300"> • {matchedProfile.age} yrs</span> : null}
                  </div>
                  <div className="col-span-2">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Year &amp; Course / Grade</span>
                    <span className="font-semibold">{matchedProfile.grade_section || 'UC Main Student'} • UC Main Campus</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Create Your New Password (min. 8 characters)
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    autoFocus
                    placeholder="Enter a strong personal password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Re-enter your new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || newPassword.length < 8 || !confirmPassword}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 btn-tactile disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Activating UC Main Account...
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" /> Set Password &amp; Continue
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* PHASE 2B: RETURNING ACTIVATED STUDENT PASSWORD */}
          {phase === 'password' && matchedProfile && (
            <form onSubmit={handlePasswordLoginSubmit} className="space-y-4 animate-fade-in">
              <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span className="font-mono text-sky-700 dark:text-sky-300">{matchedProfile.student_id_number}</span>
                    <span>• {matchedProfile.first_name} {matchedProfile.last_name}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 pl-6">
                    {matchedProfile.grade_section || 'UC Main Student'}
                    {matchedProfile.age ? ` • Age ${matchedProfile.age}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleResetToLookup}
                  className="text-[11px] font-bold text-sky-600 dark:text-sky-400 hover:underline shrink-0"
                >
                  Change ID
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Student Portal Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    autoFocus
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !password.trim()}
                className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 btn-tactile disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Signing In...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" /> Verify &amp; Open Safe Space
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>Already have a case token?</span>
            <button
              type="button"
              onClick={onNavigateToTracker}
              className="font-bold text-sky-600 dark:text-sky-400 hover:underline"
            >
              Track Case Token Directly &rarr;
            </button>
          </div>
        </div>

        {/* Right: Privacy Safeguards & Quick Demo IDs */}
        <div data-tour="student-safeguards" className="lg:col-span-5 space-y-4">
          <div className="neu-card rounded-3xl p-5 space-y-3.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              LMS Roster &amp; Privacy Safeguards
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>Pre-Loaded Registrar Roster:</strong> Just like our LMS, entering your School ID pulls your enrolled credentials and prompts first-time users to create a password.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>3 Reports / Week Limit:</strong> Stops spam floods while blocking outside campuses automatically.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <EyeOff className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>Pseudonymous Shield (RA 10173):</strong> Counselors only see your random token until you click <em>Reveal Identity</em>.
                </p>
              </div>
            </div>
          </div>

          {/* Demo UC Main Student Accounts */}
          <div className="liquid-glass rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Demo UC Main Student IDs
              </span>
              <span className="text-[10px] font-mono text-slate-400">Click to test</span>
            </div>
            <div className="space-y-2">
              {DEMO_UC_MAIN_STUDENTS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleQuickDemoClick(s.id, s.tone)}
                  className={`w-full p-2.5 rounded-xl border transition-all text-left flex items-center justify-between gap-2 ${
                    s.tone === 'rose'
                      ? 'bg-rose-50/70 hover:bg-rose-100/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/70'
                      : s.tone === 'amber'
                      ? 'bg-amber-50/70 hover:bg-amber-100/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/70'
                      : 'bg-slate-50 hover:bg-sky-50 dark:bg-slate-800/80 dark:hover:bg-sky-950/40 border-slate-200 dark:border-slate-700 hover:border-sky-300'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <span
                        className={`font-mono ${
                          s.tone === 'rose'
                            ? 'text-rose-600 dark:text-rose-400'
                            : s.tone === 'amber'
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-sky-600 dark:text-sky-400'
                        }`}
                      >
                        {s.id}
                      </span>
                      <span>• {s.name}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{s.info}</div>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 ${
                      s.tone === 'rose'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border-rose-300 dark:border-rose-800'
                        : s.tone === 'amber'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                        : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    }`}
                  >
                    {s.badge}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
