import React from 'react';
import { UserRole, User } from '../../types';
import { PersonaSwitcher } from './PersonaSwitcher';
import { ThemeToggle } from './ThemeToggle';
import { BraveSpaceLogo } from './BraveSpaceLogo';
import {
  ShieldCheck, Shield, FileText, Search, Users, Activity,
  HeartHandshake, LogOut, LayoutDashboard, Lock, LogIn, ChevronRight, Sliders, Home
} from 'lucide-react';

interface NavbarProps {
  currentRole: UserRole;
  currentUser: User | null;
  activeView: string;
  onNavigate: (view: string) => void;
  onSelectRole: (role: UserRole, email?: string, password?: string) => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  currentUser,
  activeView,
  onNavigate,
  onSelectRole,
  onLogout,
}) => {
  const isStaffLoggedIn = currentUser !== null && currentRole !== 'Student';

  return (
    <>
    <header className="sticky top-2 sm:top-3 z-40 w-full px-3 sm:px-6 lg:px-8 safe-pt transition-all duration-300">
      <div className="max-w-7xl mx-auto rounded-2xl liquid-glass-nav px-3 sm:px-5">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2 sm:gap-4">
          
          {/* Official BraveSpace AI Brand Logo */}
          <div
            onClick={() => onNavigate(isStaffLoggedIn ? (currentRole === 'Admin' ? 'analytics' : 'cases') : 'home')}
            className="flex items-center cursor-pointer group shrink-0 transition-transform hover:scale-[1.02]"
          >
            <BraveSpaceLogo
              size={38}
              showWordmark
              subtitle="University of Cebu"
            />
          </div>

          {/* Clean Navigation Links based on Login State */}
          <nav className="hidden md:flex items-center gap-1 neu-inset p-1.5 rounded-xl text-xs font-medium">
            {!isStaffLoggedIn ? (
              /* Public Student Links */
              <>
                <button
                  onClick={() => onNavigate('home')}
                  className={`px-3 py-1.5 rounded-lg transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'home'
                      ? 'neu-pill text-slate-900 dark:text-white font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Home
                </button>

                <button
                  onClick={() => onNavigate('report')}
                  className={`px-3 py-1.5 rounded-lg transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'report'
                      ? 'neu-pill text-slate-900 dark:text-white font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5 text-sky-500" /> File Report
                </button>

                <button
                  onClick={() => onNavigate('tracker')}
                  className={`px-3 py-1.5 rounded-lg transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'tracker'
                      ? 'neu-pill text-slate-900 dark:text-white font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Search className="w-3.5 h-3.5 text-sky-500" /> Track Token
                </button>

                <button
                  onClick={() => onNavigate('hotlines')}
                  className={`px-3 py-1.5 rounded-lg transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'hotlines'
                      ? 'neu-pill text-slate-900 dark:text-white font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <HeartHandshake className="w-3.5 h-3.5 text-rose-500" /> Support
                </button>
              </>
            ) : currentRole === 'Counselor' ? (
              /* Authenticated Counselor Links */
              <>
                <button
                  onClick={() => onNavigate('cases')}
                  className={`px-3 py-1.5 rounded-md transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'cases'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-sky-500" /> Case Docket
                </button>

                <button
                  onClick={() => onNavigate('analytics')}
                  className={`px-3 py-1.5 rounded-md transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'analytics'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5 text-emerald-500" /> Telemetry & Analytics
                </button>
              </>
            ) : (
              /* Authenticated Admin Links */
              <>
                <button
                  onClick={() => onNavigate('analytics')}
                  className={`px-3 py-1.5 rounded-md transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'analytics'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5 text-sky-500" /> Analytics
                </button>

                <button
                  onClick={() => onNavigate('cases')}
                  className={`px-3 py-1.5 rounded-md transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'cases'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-sky-500" /> All Cases
                </button>

                <button
                  onClick={() => onNavigate('staff')}
                  className={`px-3 py-1.5 rounded-md transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'staff'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 text-sky-500" /> Users &amp; Roster
                </button>

                <button
                  onClick={() => onNavigate('audit')}
                  className={`px-3 py-1.5 rounded-md transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'audit'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-sky-500" /> Audit Log
                </button>

                <button
                  onClick={() => onNavigate('settings')}
                  className={`px-3 py-1.5 rounded-md transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'settings'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5 text-sky-500" /> Settings
                </button>
              </>
            )}
          </nav>

          {/* Right Action: Theme Toggle + Staff Login vs Profile */}
          <div className="flex items-center gap-2">
            <ThemeToggle />

            {!isStaffLoggedIn ? (
              <div className="flex items-center gap-2">
                {currentUser && currentUser.role === 'Student' && (
                  <div className="flex items-center gap-1.5">
                    <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span className="font-mono">{currentUser.student_id_number}</span>
                      <span className="text-[10px] opacity-80">• UC Main</span>
                    </span>
                    <button
                      onClick={onLogout}
                      className="px-2 py-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-medium transition-colors flex items-center gap-1"
                      title="Sign Out Student ID"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Sign Out</span>
                    </button>
                  </div>
                )}

                <button
                  onClick={() => onNavigate('staff-login')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                    activeView === 'staff-login'
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5 text-sky-500" />
                  <span className="hidden sm:inline">Counselor Portal</span>
                  <span className="sm:hidden">Login</span>
                </button>
              </div>
            ) : (
              <>
                <PersonaSwitcher
                  currentRole={currentRole}
                  currentUser={currentUser}
                  onSelectRole={onSelectRole}
                />

                <button
                  onClick={onLogout}
                  className="px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-medium transition-colors flex items-center gap-1"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>

    {/* iOS-Style Floating Liquid Glass Bottom Tab Bar (Mobile Only) */}
    <nav className="md:hidden fixed bottom-3 left-3 right-3 z-40 rounded-2xl liquid-glass-nav px-2 py-2 safe-pb flex items-center justify-around text-[11px] font-semibold">
      {!isStaffLoggedIn ? (
        <>
          <button
            onClick={() => onNavigate('home')}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[60px] py-1 rounded-xl transition-all ${activeView === 'home' ? 'text-sky-600 dark:text-sky-400 bg-sky-500/10 font-bold' : 'text-slate-500 dark:text-slate-400'}`}
          >
            <Home className="w-4 h-4" />
            <span>Home</span>
          </button>
          <button
            onClick={() => onNavigate('report')}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[60px] py-1 rounded-xl transition-all ${activeView === 'report' ? 'text-sky-600 dark:text-sky-400 bg-sky-500/10 font-bold' : 'text-slate-500 dark:text-slate-400'}`}
          >
            <Shield className="w-4 h-4" />
            <span>Report</span>
          </button>
          <button
            onClick={() => onNavigate('tracker')}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[60px] py-1 rounded-xl transition-all ${activeView === 'tracker' ? 'text-sky-600 dark:text-sky-400 bg-sky-500/10 font-bold' : 'text-slate-500 dark:text-slate-400'}`}
          >
            <Search className="w-4 h-4" />
            <span>Track</span>
          </button>
          <button
            onClick={() => onNavigate('hotlines')}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[60px] py-1 rounded-xl transition-all ${activeView === 'hotlines' ? 'text-rose-600 dark:text-rose-400 bg-rose-500/10 font-bold' : 'text-slate-500 dark:text-slate-400'}`}
          >
            <HeartHandshake className="w-4 h-4" />
            <span>Support</span>
          </button>
        </>
      ) : (
        <>
          <button
            onClick={() => onNavigate('cases')}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[60px] py-1 rounded-xl transition-all ${activeView === 'cases' ? 'text-sky-600 dark:text-sky-400 bg-sky-500/10 font-bold' : 'text-slate-500 dark:text-slate-400'}`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Cases</span>
          </button>
          <button
            onClick={() => onNavigate('analytics')}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[60px] py-1 rounded-xl transition-all ${activeView === 'analytics' ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 font-bold' : 'text-slate-500 dark:text-slate-400'}`}
          >
            <Activity className="w-4 h-4" />
            <span>Analytics</span>
          </button>
          {currentRole === 'Admin' && (
            <>
              <button
                onClick={() => onNavigate('staff')}
                className={`flex flex-col items-center justify-center gap-0.5 min-w-[60px] py-1 rounded-xl transition-all ${activeView === 'staff' ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 font-bold' : 'text-slate-500 dark:text-slate-400'}`}
              >
                <Users className="w-4 h-4" />
                <span>Roster</span>
              </button>
              <button
                onClick={() => onNavigate('audit')}
                className={`flex flex-col items-center justify-center gap-0.5 min-w-[60px] py-1 rounded-xl transition-all ${activeView === 'audit' ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10 font-bold' : 'text-slate-500 dark:text-slate-400'}`}
              >
                <FileText className="w-4 h-4" />
                <span>Audit</span>
              </button>
            </>
          )}
        </>
      )}
    </nav>
    </>
  );
};