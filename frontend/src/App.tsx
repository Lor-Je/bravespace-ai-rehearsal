import React, { useState, useEffect, useMemo } from 'react';
import { api, getStoredUser, clearStoredToken } from './api/client';
import { UserRole, User, WeeklyQuota } from './types';
import { Navbar } from './components/common/Navbar';
import { GeometricBackdrop } from './components/common/GeometricBackdrop';
import { BraveSpaceLogo } from './components/common/BraveSpaceLogo';
import { LandingPage } from './components/landing/LandingPage';
import { StaffLoginPage } from './components/auth/StaffLoginPage';
import { StudentLoginGate } from './components/student/StudentLoginGate';
import { ReportWizard } from './components/student/ReportWizard';
import { TokenTracker } from './components/student/TokenTracker';
import { EmergencyResources } from './components/student/EmergencyResources';
import { CaseQueue } from './components/counselor/CaseQueue';
import { AnalyticsDashboard } from './components/admin/AnalyticsDashboard';
import { StaffManagement } from './components/admin/StaffManagement';
import { AuditLogViewer } from './components/admin/AuditLogViewer';
import { SystemSettings } from './components/admin/SystemSettings';
import { DefenseTutorialOverlay, TourControllerBridge } from './components/tutorial/DefenseTutorialOverlay';

export function App() {
  const [currentRole, setCurrentRole] = useState<UserRole>('Student');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [weeklyQuota, setWeeklyQuota] = useState<WeeklyQuota | null>(null);
  const [activeView, setActiveView] = useState<string>('home');
  const [trackerToken, setTrackerToken] = useState<string>('');

  useEffect(() => {
    const savedUser = getStoredUser();
    if (savedUser) {
      setCurrentUser(savedUser);
      setCurrentRole(savedUser.role as UserRole);
      if (savedUser.role === 'Student') {
        setActiveView('report');
        api.getStudentQuota()
          .then((q) => setWeeklyQuota(q))
          .catch(() => {
            clearStoredToken();
            setCurrentUser(null);
            setWeeklyQuota(null);
          });
      } else {
        setActiveView(savedUser.role === 'Admin' ? 'analytics' : 'cases');
      }
    }
  }, []);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setCurrentRole(user.role as UserRole);
    setWeeklyQuota(null);
    setActiveView(user.role === 'Admin' ? 'analytics' : 'cases');
  };

  const handleStudentLoginSuccess = (user: User, quota: WeeklyQuota) => {
    setCurrentUser(user);
    setCurrentRole('Student');
    setWeeklyQuota(quota);
    setActiveView('report');
  };

  const handleSelectRole = async (role: UserRole, email?: string, password?: string) => {
    if (role === 'Student') {
      clearStoredToken();
      setCurrentUser(null);
      setWeeklyQuota(null);
      setCurrentRole('Student');
      setActiveView('report');
      return;
    }

    if (email && password) {
      try {
        const res = await api.login(email, password);
        setCurrentUser(res.user);
        setWeeklyQuota(null);
        setCurrentRole(role);
        setActiveView(role === 'Admin' ? 'analytics' : 'cases');
      } catch (err: any) {
        alert(err.message || 'Login failed for persona.');
      }
    }
  };

  const handleLogout = () => {
    clearStoredToken();
    setCurrentUser(null);
    setWeeklyQuota(null);
    setCurrentRole('Student');
    setActiveView('report');
  };

  const handleReportSubmitted = (token: string) => {
    setTrackerToken(token);
  };

  const handleNavigateToTracker = (token?: string) => {
    if (token) setTrackerToken(token);
    setActiveView('tracker');
  };

  const tourBridge: TourControllerBridge = useMemo(
    () => ({
      currentRole,
      currentUser,
      activeView,
      ensurePublicStudent: () => {
        clearStoredToken();
        setCurrentUser(null);
        setWeeklyQuota(null);
        setCurrentRole('Student');
      },
      ensureStudentLogin: async (studentId: string) => {
        if (currentUser?.role === 'Student' && currentUser?.student_id_number === studentId) {
          return;
        }
        const res = await api.studentLogin(studentId, 'StudentPass123!');
        setCurrentUser(res.user);
        setCurrentRole('Student');
        setWeeklyQuota(res.weekly_quota);
      },
      ensureStaffLogin: async (email: string, password: string, role: 'Counselor' | 'Admin') => {
        if (currentUser?.email === email && currentRole === role) {
          return;
        }
        const res = await api.login(email, password);
        setCurrentUser(res.user);
        setWeeklyQuota(null);
        setCurrentRole(role);
      },
      navigate: (view: string, token?: string) => {
        if (token !== undefined) {
          setTrackerToken(token);
        }
        setActiveView(view);
      },
    }),
    [currentRole, currentUser, activeView]
  );

  const isStaffLoggedIn = currentUser !== null && currentRole !== 'Student';

  return (
    <div className="min-h-screen relative text-[var(--text-secondary)] flex flex-col font-sans transition-colors duration-300">
      {/* Persistent Apple-inspired Liquid Mesh & Geometric Backdrop */}
      <GeometricBackdrop />

      {/* Floating Liquid Glass Navbar */}
      <Navbar
        currentRole={currentRole}
        currentUser={currentUser}
        activeView={activeView}
        onNavigate={(view) => setActiveView(view)}
        onSelectRole={handleSelectRole}
        onLogout={handleLogout}
      />

      {/* Interactive Final Defense Walkthrough Launcher & Spotlight HUD */}
      <DefenseTutorialOverlay bridge={tourBridge} />

      {/* Main Viewport Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8">
        {/* PUBLIC STUDENT & LOGIN VIEWS (When NOT authenticated as Staff) */}
        {!isStaffLoggedIn && (
          <>
            {activeView === 'home' && (
              <LandingPage
                onStartReport={() => setActiveView('report')}
                onTrackToken={() => setActiveView('tracker')}
                onCounselorPortal={() => setActiveView('staff-login')}
                onEmergencyHotlines={() => setActiveView('hotlines')}
              />
            )}

            {activeView === 'report' && (
              currentUser && currentUser.role === 'Student' ? (
                <ReportWizard
                  studentUser={currentUser}
                  weeklyQuota={weeklyQuota}
                  onQuotaUpdated={setWeeklyQuota}
                  onReportSubmitted={handleReportSubmitted}
                  onNavigateToTracker={handleNavigateToTracker}
                  onNavigateToHotlines={() => setActiveView('hotlines')}
                />
              ) : (
                <StudentLoginGate
                  onStudentLoginSuccess={handleStudentLoginSuccess}
                  onNavigateToTracker={() => setActiveView('tracker')}
                />
              )
            )}

            {activeView === 'tracker' && (
              <TokenTracker
                initialToken={trackerToken}
                onNavigateToReport={() => setActiveView('report')}
              />
            )}

            {activeView === 'hotlines' && (
              <div className="max-w-3xl mx-auto space-y-6">
                <EmergencyResources />
              </div>
            )}

            {activeView === 'staff-login' && (
              <StaffLoginPage
                onLoginSuccess={handleLoginSuccess}
                onNavigateToStudentPortal={() => setActiveView('report')}
              />
            )}
          </>
        )}

        {/* PROTECTED COUNSELOR WORKSPACE */}
        {isStaffLoggedIn && currentRole === 'Counselor' && (
          <>
            {activeView === 'cases' && (
              <CaseQueue
                key={`${currentUser?.user_id}-${currentUser?.department}`}
                currentUser={currentUser}
                initialDepartment={currentUser?.department}
              />
            )}

            {activeView === 'analytics' && (
              <AnalyticsDashboard key={`counselor-analytics-${currentUser?.user_id}`} />
            )}
          </>
        )}

        {/* PROTECTED ADMIN WORKSPACE */}
        {isStaffLoggedIn && currentRole === 'Admin' && (
          <>
            {activeView === 'analytics' && (
              <AnalyticsDashboard key={`admin-analytics-${currentUser?.user_id}`} />
            )}

            {activeView === 'cases' && (
              <CaseQueue
                key={`admin-cases-${currentUser?.user_id}`}
                currentUser={currentUser}
                initialDepartment="All"
              />
            )}

            {activeView === 'staff' && (
              <StaffManagement />
            )}

            {activeView === 'audit' && (
              <AuditLogViewer />
            )}

            {activeView === 'settings' && (
              <SystemSettings />
            )}
          </>
        )}
      </main>

      {/* Institutional Liquid Glass Footer (extra bottom margin on mobile for floating tab bar) */}
      <footer className="mt-auto px-3.5 sm:px-6 lg:px-8 pb-24 md:pb-6 pt-4">
        <div className="max-w-7xl mx-auto rounded-2xl liquid-glass py-5 px-6 text-xs text-slate-500 dark:text-slate-400 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="flex items-center gap-2.5">
            <BraveSpaceLogo
              size={34}
              showWordmark
              subtitle="Safe Spaces & Restorative Justice Management System"
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 text-[11px] text-slate-400">
            <span>DepEd Order No. 40, s. 2012</span>
            <span>•</span>
            <span>Anti-Bullying Act (RA 10627)</span>
            <span>•</span>
            <span>Safe Spaces Act (RA 11313)</span>
            <span>•</span>
            <span>Data Privacy Act (RA 10173)</span>
          </div>

          <div className="text-[11px] text-slate-400 font-mono">
            © 2026 University of Cebu
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
