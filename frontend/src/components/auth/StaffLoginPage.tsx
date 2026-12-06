import React, { useState } from 'react';
import { api } from '../../api/client';
import { User } from '../../types';
import { BraveSpaceLogo } from '../common/BraveSpaceLogo';
import {
  ShieldCheck, Lock, Mail, Key, ArrowLeft, LogIn, AlertCircle,
  RefreshCw, School, Users, Briefcase, Shield
} from 'lucide-react';

interface StaffLoginPageProps {
  onLoginSuccess: (user: User) => void;
  onNavigateToStudentPortal: () => void;
}

export const StaffLoginPage: React.FC<StaffLoginPageProps> = ({
  onLoginSuccess,
  onNavigateToStudentPortal,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please enter your institutional email and password.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.login(email.trim(), password.trim());
      onLoginSuccess(res.user);
    } catch (err: any) {
      setError(err.message || 'Invalid credentials. Please verify your email and password.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setLoading(true);
    setError(null);
    try {
      const res = await api.login(demoEmail, demoPass);
      onLoginSuccess(res.user);
    } catch (err: any) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-8 px-4 animate-fade-in">
      <div className="w-full max-w-md space-y-5">
        
        {/* Back Link to Anonymous Student Portal */}
        <button
          onClick={onNavigateToStudentPortal}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-sky-600 dark:hover:text-sky-400 transition-colors font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Anonymous Student Portal
        </button>

        {/* Login Card */}
        <div className="rounded-3xl liquid-glass p-6 sm:p-8">
          
          {/* Institutional Header */}
          <div className="text-center pb-5 border-b border-slate-200/70 dark:border-slate-700/60">
            <div className="inline-flex items-center justify-center p-2 rounded-2xl neu-pill mx-auto mb-3">
              <BraveSpaceLogo size={64} animated />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
              University of Cebu System
            </span>
            <h2 className="font-bold text-lg text-slate-900 dark:text-white mt-1">
              Staff & Counselor Portal
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Child Protection Committee & OSA Case Management
            </p>
          </div>

          {error && (
            <div className="mt-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="mt-5 space-y-3.5 text-xs">
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Institutional Email
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="counselor@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
                />
                <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Account Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-xs focus:outline-none focus:border-sky-500"
                />
                <Key className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-sm mt-1"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Verifying...
                </>
              ) : (
                <>
                  <LogIn className="w-3.5 h-3.5" /> Sign In to Workspace
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Login */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block text-center mb-2.5">
              Demo Access Profiles
            </span>

            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => handleQuickLogin('counselor.k12@bravespace.edu', 'CounselorPass123!')}
                className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-left transition-colors flex items-center justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <School className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="font-medium text-xs text-slate-900 dark:text-white">
                      Maria Corazon Dela Cruz, RGC
                    </div>
                    <div className="text-[10px] text-slate-400">
                      DepEd K-12 CPC Desk Lead
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-medium">
                  K-12
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('counselor.osa@bravespace.edu', 'CounselorPass123!')}
                className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-left transition-colors flex items-center justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                    <Briefcase className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="font-medium text-xs text-slate-900 dark:text-white">
                      Prof. Ronald Mendoza
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Office of Student Affairs (OSA)
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-sky-600 dark:text-sky-400 font-medium">
                  College
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('admin@bravespace.edu', 'AdminPass123!')}
                className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-left transition-colors flex items-center justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Shield className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="font-medium text-xs text-slate-900 dark:text-white">
                      Dr. Alicia Santos
                    </div>
                    <div className="text-[10px] text-slate-400">
                      System Administrator
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400 font-medium">
                  Admin
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};