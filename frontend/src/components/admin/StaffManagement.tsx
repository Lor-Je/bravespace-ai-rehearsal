import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../api/client';
import { User } from '../../types';
import {
  Users, UserPlus, AlertCircle, RefreshCw, Mail, X, ShieldCheck,
  GraduationCap, Upload, Search, KeyRound, CheckCircle2, FileSpreadsheet, RotateCcw
} from 'lucide-react';

const SAMPLE_REGISTRAR_CSV = `student_id_number,first_name,last_name,age,year_course,department,campus_code
23861001,Kenji,Tanaka,20,BSIT 3rd Year - Section B,College_OSA,UC-MAIN
23861002,Bianca,Mendoza,19,BSCS 2nd Year - Section A,College_OSA,UC-MAIN
23861003,Rafael,Dizon,17,Grade 12 STEM - Newton,K12_BasicEd,UC-MAIN`;

export const StaffManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'students' | 'staff'>('students');

  // Staff states
  const [staffList, setStaffList] = useState<User[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(true);
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'Admin' | 'Counselor'>('Counselor');
  const [department, setDepartment] = useState<'K12_BasicEd' | 'College_OSA'>('K12_BasicEd');
  const [submittingStaff, setSubmittingStaff] = useState(false);
  const [staffError, setStaffError] = useState<string | null>(null);

  // Student Roster (LMS Registrar Sync) states
  const [studentList, setStudentList] = useState<User[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [studentSearch, setStudentSearch] = useState('');
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [showImportCsvModal, setShowImportCsvModal] = useState(false);

  const [stId, setStId] = useState('');
  const [stFirstName, setStFirstName] = useState('');
  const [stLastName, setStLastName] = useState('');
  const [stAge, setStAge] = useState('20');
  const [stYearCourse, setStYearCourse] = useState('BSIT 3rd Year - Section A');
  const [stDepartment, setStDepartment] = useState<'K12_BasicEd' | 'College_OSA'>('College_OSA');
  const [stCampus, setStCampus] = useState<'UC-MAIN' | 'UC-BANILAD'>('UC-MAIN');
  const [submittingStudent, setSubmittingStudent] = useState(false);
  const [studentError, setStudentError] = useState<string | null>(null);
  const [studentBanner, setStudentBanner] = useState<string | null>(null);

  // CSV Import states
  const [csvText, setCsvText] = useState('');
  const [importingCsv, setImportingCsv] = useState(false);
  const [importResult, setImportResult] = useState<{
    imported_count: number;
    skipped_count: number;
    imported_ids: string[];
  } | null>(null);
  const csvFileInputRef = useRef<HTMLInputElement | null>(null);

  const fetchStaff = async () => {
    setLoadingStaff(true);
    try {
      const data = await api.listStaff();
      setStaffList(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingStaff(false);
    }
  };

  const fetchStudents = async (query?: string) => {
    setLoadingStudents(true);
    try {
      const data = await api.listStudents(query);
      setStudentList(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingStudents(false);
    }
  };

  useEffect(() => {
    fetchStaff();
    fetchStudents();
  }, []);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !password.trim()) {
      setStaffError('Please fill in all required fields.');
      return;
    }

    setSubmittingStaff(true);
    setStaffError(null);
    try {
      await api.createStaff({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
        password: password.trim(),
        role,
        department,
      });
      setShowAddStaffModal(false);
      setFirstName('');
      setLastName('');
      setEmail('');
      setPassword('');
      fetchStaff();
    } catch (err: any) {
      setStaffError(err.message || 'Failed to create staff account.');
    } finally {
      setSubmittingStaff(false);
    }
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stId.trim() || !stFirstName.trim() || !stLastName.trim() || !stYearCourse.trim()) {
      setStudentError('Please fill in School ID, Student Name, and Year & Course.');
      return;
    }

    setSubmittingStudent(true);
    setStudentError(null);
    try {
      const created = await api.createStudent({
        student_id_number: stId.trim(),
        first_name: stFirstName.trim(),
        last_name: stLastName.trim(),
        age: stAge ? parseInt(stAge, 10) : undefined,
        grade_section: stYearCourse.trim(),
        department: stDepartment,
        campus_code: stCampus,
      });
      setShowAddStudentModal(false);
      setStudentBanner(
        `Added ${created.first_name} ${created.last_name} (ID: ${created.student_id_number}). On first login, they will enter their School ID and be prompted to set a new password!`
      );
      setStId('');
      setStFirstName('');
      setStLastName('');
      setStAge('20');
      fetchStudents(studentSearch);
    } catch (err: any) {
      setStudentError(err.message || 'Failed to add student record.');
    } finally {
      setSubmittingStudent(false);
    }
  };

  const handleCsvFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ''));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvText.trim()) return;
    setImportingCsv(true);
    setStudentError(null);
    setImportResult(null);
    try {
      const res = await api.importStudentsCsv(csvText);
      setImportResult(res);
      setStudentBanner(
        `Registrar CSV Import complete: ${res.imported_count} student(s) added (${res.skipped_count} skipped). All newly imported students can now activate via School ID.`
      );
      fetchStudents(studentSearch);
    } catch (err: any) {
      setStudentError(err.message || 'Failed to import CSV roster.');
    } finally {
      setImportingCsv(false);
    }
  };

  const handleToggleStatus = async (user: User) => {
    try {
      await api.updateStaff(user.user_id, {
        is_active: !user.is_active,
      });
      if (user.role === 'Student') {
        fetchStudents(studentSearch);
      } else {
        fetchStaff();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update account status.');
    }
  };

  const handleResetStudentPw = async (student: User) => {
    try {
      await api.resetStudentPassword(student.user_id);
      setStudentBanner(
        `Reset ${student.student_id_number} (${student.first_name} ${student.last_name}) back to First-Time Login mode — they will be prompted to create a new password next login.`
      );
      fetchStudents(studentSearch);
    } catch (err: any) {
      alert(err.message || 'Failed to reset student password.');
    }
  };

  const activeStaffCount = staffList.filter((u) => u.is_active).length;
  const pendingActivationCount = studentList.filter((s) => s.must_set_password).length;

  const filteredStudents = studentList.filter((s) => {
    if (!studentSearch.trim()) return true;
    const q = studentSearch.toLowerCase();
    return (
      (s.student_id_number || '').toLowerCase().includes(q) ||
      `${s.first_name} ${s.last_name}`.toLowerCase().includes(q) ||
      (s.grade_section || '').toLowerCase().includes(q)
    );
  });

  const getDeptLabel = (dept?: string) =>
    dept === 'K12_BasicEd'
      ? 'DepEd K-12 CPC'
      : dept === 'College_OSA'
      ? 'College OSA'
      : 'University System Admin';

  return (
    <div data-tour="admin-staff" className="space-y-5 sm:space-y-6 animate-fade-in max-w-6xl mx-auto pb-8">
      {/* Liquid Glass Header */}
      <div className="relative overflow-hidden p-5 sm:p-6 rounded-3xl liquid-glass space-y-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 w-52 h-52 rounded-full bg-gradient-to-br from-sky-400/20 via-indigo-400/15 to-cyan-300/10 blur-3xl"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-sky-500/25 shrink-0">
              {activeTab === 'students' ? <GraduationCap className="w-5 h-5" /> : <Users className="w-5 h-5" />}
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold text-sky-600 dark:text-sky-400 uppercase tracking-widest">
                Access Control &amp; UC Main LMS Registrar Roster
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                {activeTab === 'students' ? 'UC Main Student Roster (LMS Sync)' : 'Staff & Counselor Registry'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {activeTab === 'students'
                  ? 'Add students one-by-one or bulk-import via CSV. New students log in with their School ID and set their password on first login.'
                  : 'Manage authorized guidance counselors, campus departments, and active staff access.'}
              </p>
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-2">
            {activeTab === 'students' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setStudentError(null);
                    setImportResult(null);
                    setShowImportCsvModal(true);
                  }}
                  className="px-3.5 py-2.5 rounded-2xl neu-pill text-slate-700 dark:text-slate-200 hover:text-sky-600 dark:hover:text-sky-300 font-bold text-xs transition-all flex items-center gap-1.5 btn-tactile"
                >
                  <Upload className="w-3.5 h-3.5 text-sky-500" /> Import CSV
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudentError(null);
                    setShowAddStudentModal(true);
                  }}
                  className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-lg shadow-sky-500/25 btn-tactile"
                >
                  <UserPlus className="w-4 h-4" /> Add Student
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setStaffError(null);
                  setShowAddStaffModal(true);
                }}
                className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs transition-all flex items-center gap-2 shadow-lg shadow-sky-500/25 btn-tactile"
              >
                <UserPlus className="w-4 h-4" /> Authorize Staff
              </button>
            )}
          </div>
        </div>

        {/* Segmented Tab Bar: Student Roster vs Staff Accounts */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/40 dark:border-white/10">
          <div className="inline-flex items-center gap-1 p-1 rounded-2xl neu-inset text-xs font-bold self-start">
            <button
              type="button"
              onClick={() => setActiveTab('students')}
              className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 btn-tactile ${
                activeTab === 'students'
                  ? 'neu-pill text-sky-600 dark:text-sky-300'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Student Roster</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300">
                {studentList.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('staff')}
              className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 btn-tactile ${
                activeTab === 'staff'
                  ? 'neu-pill text-sky-600 dark:text-sky-300'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Staff &amp; Counselors</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-slate-500/15 text-slate-700 dark:text-slate-300">
                {staffList.length}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap text-xs">
            {activeTab === 'students' ? (
              <>
                <span className="px-3 py-1 rounded-full neu-pill font-bold text-emerald-700 dark:text-emerald-300">
                  {studentList.length - pendingActivationCount} Activated
                </span>
                <span className="px-3 py-1 rounded-full neu-pill font-bold text-amber-700 dark:text-amber-300">
                  {pendingActivationCount} First-Time Pending
                </span>
              </>
            ) : (
              <span className="px-3 py-1 rounded-full neu-pill font-bold text-slate-700 dark:text-slate-200">
                {activeStaffCount}/{staffList.length} Active Staff
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Success Banner after Adding / Importing Student */}
      {studentBanner && activeTab === 'students' && (
        <div className="p-4 rounded-2xl liquid-glass border-emerald-400/60 flex items-start justify-between gap-3 text-xs text-emerald-900 dark:text-emerald-200 animate-fade-in">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <span className="font-semibold leading-relaxed">{studentBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setStudentBanner(null)}
            className="text-emerald-600 hover:text-emerald-800 dark:text-emerald-300 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ==================== TAB 1: STUDENT ROSTER (LMS SYNC) ==================== */}
      {activeTab === 'students' && (
        <div className="space-y-4">
          {/* Search Bar */}
          <div className="p-3 rounded-2xl liquid-glass flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search students by School ID (e.g. 23804800), name, or year & course..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-sky-500"
              />
            </div>
            <button
              type="button"
              onClick={() => fetchStudents(studentSearch)}
              className="px-3 py-2 rounded-xl neu-pill text-xs font-bold text-sky-600 dark:text-sky-400 flex items-center gap-1.5 btn-tactile"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingStudents ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>

          {loadingStudents ? (
            <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400 font-mono">
              <div className="w-12 h-12 rounded-2xl liquid-glass flex items-center justify-center mx-auto mb-3">
                <RefreshCw className="w-5 h-5 text-sky-500 animate-spin" />
              </div>
              Loading UC Main student roster...
            </div>
          ) : (
            <>
              {/* Mobile Student Cards */}
              <div className="space-y-3 sm:hidden">
                {filteredStudents.map((st) => (
                  <div key={st.user_id} className="p-4 rounded-3xl liquid-glass space-y-2.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono font-extrabold text-sky-600 dark:text-sky-400">
                          {st.student_id_number}
                        </span>
                        <div className="font-bold text-slate-900 dark:text-white text-sm">
                          {st.first_name} {st.last_name} {st.age ? `• ${st.age} yrs` : ''}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {st.grade_section || 'Enrolled Student'} • {st.campus_code || 'UC-MAIN'}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border shrink-0 ${
                          st.must_set_password
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/40'
                            : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
                        }`}
                      >
                        {st.must_set_password ? 'FIRST LOGIN' : 'ACTIVATED'}
                      </span>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/40 dark:border-white/10">
                      {!st.must_set_password && (
                        <button
                          type="button"
                          onClick={() => handleResetStudentPw(st)}
                          className="px-2.5 py-1 rounded-xl neu-pill text-[11px] font-bold text-amber-700 dark:text-amber-300"
                        >
                          Reset PW
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(st)}
                        className={`px-2.5 py-1 rounded-xl neu-pill text-[11px] font-bold ${
                          st.is_active ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                      >
                        {st.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Student Roster Table */}
              <div className="hidden sm:block rounded-3xl liquid-glass overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-white/40 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400 uppercase font-bold text-[10px] tracking-widest border-b border-white/50 dark:border-white/10">
                      <tr>
                        <th className="px-5 py-4">School ID</th>
                        <th className="px-5 py-4">Student &amp; Age</th>
                        <th className="px-5 py-4">Year &amp; Course / Grade</th>
                        <th className="px-5 py-4">Campus / Desk</th>
                        <th className="px-5 py-4">LMS Login Status</th>
                        <th className="px-5 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/40 dark:divide-white/10">
                      {filteredStudents.map((st) => (
                        <tr key={st.user_id} className="hover:bg-white/40 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="px-5 py-4 font-mono font-extrabold text-sky-700 dark:text-sky-300">
                            {st.student_id_number}
                          </td>
                          <td className="px-5 py-4">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {st.first_name} {st.last_name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {st.age ? `Age ${st.age}` : 'Age N/A'} • {st.email}
                            </div>
                          </td>
                          <td className="px-5 py-4 font-semibold text-slate-700 dark:text-slate-200">
                            {st.grade_section || '—'}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                                  st.campus_code === 'UC-MAIN'
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
                                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/40'
                                }`}
                              >
                                {st.campus_code || 'UC-MAIN'}
                              </span>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                {st.department === 'K12_BasicEd' ? 'K-12' : 'College'}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            {!st.is_active ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-400/40">
                                SUSPENDED
                              </span>
                            ) : st.must_set_password ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-400/40">
                                <KeyRound className="w-3 h-3" />
                                NEEDS PASSWORD SETUP
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/40">
                                <CheckCircle2 className="w-3 h-3" />
                                ACTIVATED
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {!st.must_set_password && (
                                <button
                                  type="button"
                                  onClick={() => handleResetStudentPw(st)}
                                  title="Reset to First-Time Login so student can set a new password"
                                  className="px-2.5 py-1.5 rounded-xl neu-pill text-[11px] font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1 btn-tactile"
                                >
                                  <RotateCcw className="w-3 h-3" /> Reset PW
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(st)}
                                className={`px-3 py-1.5 rounded-xl neu-pill text-[11px] font-bold transition-colors btn-tactile ${
                                  st.is_active
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-emerald-600 dark:text-emerald-400'
                                }`}
                              >
                                {st.is_active ? 'Deactivate' : 'Activate'}
                              </button>
                            </div>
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
      )}

      {/* ==================== TAB 2: STAFF & COUNSELORS ==================== */}
      {activeTab === 'staff' && (
        loadingStaff ? (
          <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400 font-mono">
            <div className="w-12 h-12 rounded-2xl liquid-glass flex items-center justify-center mx-auto mb-3">
              <RefreshCw className="w-5 h-5 text-sky-500 animate-spin" />
            </div>
            Loading staff directory...
          </div>
        ) : (
          <>
            {/* Mobile Liquid Glass Cards */}
            <div className="space-y-3 sm:hidden">
              {staffList.map((user) => {
                const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase();
                return (
                  <div key={user.user_id} className="p-4 rounded-3xl liquid-glass space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white text-sm truncate">
                            {user.first_name} {user.last_name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                            {user.email}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border shrink-0 ${
                          user.is_active
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/40'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${user.is_active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        {user.is_active ? 'ACTIVE' : 'PAUSED'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/40 dark:border-white/10">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-full neu-pill text-[11px] font-bold text-sky-700 dark:text-sky-300">
                          {user.role}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          {getDeptLabel(user.department)}
                        </span>
                      </div>
                      <button
                        onClick={() => handleToggleStatus(user)}
                        className={`px-3 py-1.5 rounded-xl neu-pill text-xs font-bold transition-colors btn-tactile ${
                          user.is_active ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {user.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Frosted Liquid Glass Table */}
            <div className="hidden sm:block rounded-3xl liquid-glass overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/40 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400 uppercase font-bold text-[10px] tracking-widest border-b border-white/50 dark:border-white/10">
                    <tr>
                      <th className="px-5 py-4">Staff Member</th>
                      <th className="px-5 py-4">Role</th>
                      <th className="px-5 py-4">Department Unit</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/40 dark:divide-white/10">
                    {staffList.map((user) => {
                      const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase();
                      return (
                        <tr key={user.user_id} className="hover:bg-white/40 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-9 h-9 rounded-2xl text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm ${
                                  user.role === 'Admin'
                                    ? 'bg-gradient-to-br from-amber-500 to-orange-500'
                                    : 'bg-gradient-to-br from-sky-500 to-indigo-600'
                                }`}
                              >
                                {initials}
                              </div>
                              <div>
                                <div className="font-bold text-slate-900 dark:text-white text-xs">
                                  {user.first_name} {user.last_name}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5 font-mono">
                                  <Mail className="w-3 h-3 text-sky-500" /> {user.email}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold border ${
                                user.role === 'Admin'
                                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/40'
                                  : 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/40'
                              }`}
                            >
                              {user.role}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <span className="px-3 py-1 rounded-full neu-pill font-semibold text-slate-700 dark:text-slate-200 text-[11px]">
                              {getDeptLabel(user.department)}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold border ${
                                user.is_active
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
                                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/40'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${user.is_active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                              {user.is_active ? 'ACTIVE' : 'SUSPENDED'}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-right">
                            <button
                              onClick={() => handleToggleStatus(user)}
                              className={`px-3.5 py-1.5 rounded-xl neu-pill text-xs font-bold transition-colors btn-tactile ${
                                user.is_active
                                  ? 'text-rose-600 dark:text-rose-400 hover:text-rose-700'
                                  : 'text-emerald-600 dark:text-emerald-400 hover:text-emerald-700'
                              }`}
                            >
                              {user.is_active ? 'Deactivate' : 'Activate'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )
      )}

      {/* ==================== MODAL 1: ADD STUDENT ONE-BY-ONE ==================== */}
      {showAddStudentModal &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-lg animate-backdrop overflow-y-auto">
            <div className="relative w-full max-w-md my-auto rounded-3xl liquid-glass shadow-[0_32px_90px_-16px_rgba(15,23,42,0.45)] p-6 sm:p-7 text-slate-900 dark:text-slate-100 animate-modal-pop">
              <div className="flex items-center justify-between pb-4 border-b border-white/50 dark:border-white/10 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white leading-tight">
                      Add Student to Roster
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Student sets their own password on first School ID login
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowAddStudentModal(false)}
                  className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-slate-500 hover:text-rose-600 transition-colors btn-tactile"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {studentError && (
                <div className="mb-4 p-3 rounded-2xl liquid-glass border-rose-400/60 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{studentError}</span>
                </div>
              )}

              <form onSubmit={handleCreateStudent} className="space-y-3.5 text-xs">
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Official School ID <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      placeholder="e.g. 23899001"
                      value={stId}
                      onChange={(e) => setStId(e.target.value.replace(/[^0-9]/g, ''))}
                      className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Age</label>
                    <input
                      type="number"
                      min={6}
                      max={80}
                      required
                      value={stAge}
                      onChange={(e) => setStAge(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      First Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alex"
                      value={stFirstName}
                      onChange={(e) => setStFirstName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Last Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rivera"
                      value={stLastName}
                      onChange={(e) => setStLastName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Year &amp; Course (or Grade &amp; Section) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BSIT 4th Year - Section A"
                    value={stYearCourse}
                    onChange={(e) => setStYearCourse(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Department</label>
                    <select
                      value={stDepartment}
                      onChange={(e) => setStDepartment(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl neu-inset bg-white/60 dark:bg-slate-900/60 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                    >
                      <option value="College_OSA">College (OSA)</option>
                      <option value="K12_BasicEd">DepEd K-12</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Campus</label>
                    <select
                      value={stCampus}
                      onChange={(e) => setStCampus(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl neu-inset bg-white/60 dark:bg-slate-900/60 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                    >
                      <option value="UC-MAIN">UC Main (Allowed)</option>
                      <option value="UC-BANILAD">UC Banilad (Blocked Test)</option>
                    </select>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-sky-50/90 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-[11px] text-sky-900 dark:text-sky-200 leading-relaxed flex items-start gap-2">
                  <KeyRound className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                  <span>
                    <strong>LMS First-Time Flow:</strong> No password is set here. When this student enters their School ID on the Student Portal, their credentials load automatically and prompt them to create a personal password.
                  </span>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-white/40 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setShowAddStudentModal(false)}
                    className="px-4 py-2 rounded-xl neu-pill text-xs font-bold text-slate-600 dark:text-slate-300 btn-tactile"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingStudent}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-sky-500/25 transition-all btn-tactile"
                  >
                    {submittingStudent ? 'Enrolling...' : 'Enroll Student'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* ==================== MODAL 2: BULK CSV REGISTRAR IMPORT ==================== */}
      {showImportCsvModal &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-lg animate-backdrop overflow-y-auto">
            <div className="relative w-full max-w-lg my-auto rounded-3xl liquid-glass shadow-[0_32px_90px_-16px_rgba(15,23,42,0.45)] p-6 sm:p-7 text-slate-900 dark:text-slate-100 animate-modal-pop">
              <div className="flex items-center justify-between pb-4 border-b border-white/50 dark:border-white/10 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shrink-0">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white leading-tight">
                      Import Registrar Student Database (CSV)
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Bulk-load UC Main students ready for first-time LMS activation
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowImportCsvModal(false)}
                  className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-slate-500 hover:text-rose-600 transition-colors btn-tactile"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {studentError && (
                <div className="mb-3 p-3 rounded-2xl liquid-glass border-rose-400/60 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{studentError}</span>
                </div>
              )}

              {importResult && (
                <div className="mb-3 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    Imported {importResult.imported_count} student(s) • Skipped {importResult.skipped_count}
                  </div>
                  {importResult.imported_ids.length > 0 && (
                    <div className="font-mono text-[11px]">
                      New IDs: {importResult.imported_ids.join(', ')}
                    </div>
                  )}
                </div>
              )}

              <form onSubmit={handleImportCsv} className="space-y-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <input
                      ref={csvFileInputRef}
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleCsvFileSelected}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => csvFileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-xl neu-pill font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 btn-tactile"
                    >
                      <Upload className="w-3.5 h-3.5 text-sky-500" /> Upload .CSV File
                    </button>
                    <button
                      type="button"
                      onClick={() => setCsvText(SAMPLE_REGISTRAR_CSV)}
                      className="px-3 py-1.5 rounded-xl neu-pill font-bold text-emerald-700 dark:text-emerald-300 btn-tactile"
                    >
                      + Load Sample UC CSV
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    CSV Rows (Columns: student_id_number, first_name, last_name, age, year_course, department, campus_code)
                  </label>
                  <textarea
                    rows={6}
                    required
                    placeholder={SAMPLE_REGISTRAR_CSV}
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    className="w-full p-3 rounded-2xl neu-inset bg-white/50 dark:bg-slate-900/50 font-mono text-[11px] focus:outline-none focus:ring-2 focus:ring-emerald-400/50 leading-relaxed"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-white/40 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setShowImportCsvModal(false)}
                    className="px-4 py-2 rounded-xl neu-pill text-xs font-bold text-slate-600 dark:text-slate-300 btn-tactile"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={importingCsv || !csvText.trim()}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-500/25 transition-all disabled:opacity-40 btn-tactile"
                  >
                    {importingCsv ? 'Importing...' : 'Import Roster Now'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* ==================== MODAL 3: ADD STAFF ACCOUNT ==================== */}
      {showAddStaffModal &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-lg animate-backdrop overflow-y-auto">
            <div className="relative w-full max-w-md my-auto rounded-3xl liquid-glass shadow-[0_32px_90px_-16px_rgba(15,23,42,0.45)] p-6 sm:p-7 text-slate-900 dark:text-slate-100 animate-modal-pop">
              <div className="flex items-center justify-between pb-4 border-b border-white/50 dark:border-white/10 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white leading-tight">
                      Authorize New Staff
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Provision a verified counselor or admin account
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowAddStaffModal(false)}
                  className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-slate-500 hover:text-rose-600 transition-colors btn-tactile"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {staffError && (
                <div className="mb-4 p-3 rounded-2xl liquid-glass border-rose-400/60 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{staffError}</span>
                </div>
              )}

              <form onSubmit={handleCreateStaff} className="space-y-3.5 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">First Name</label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Last Name</label>
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Institutional Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="counselor@bravespace.edu"
                    className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Initial Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">System Role</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl neu-inset bg-white/60 dark:bg-slate-900/60 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                    >
                      <option value="Counselor">Guidance Counselor</option>
                      <option value="Admin">Administrator</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Department</label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl neu-inset bg-white/60 dark:bg-slate-900/60 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                    >
                      <option value="K12_BasicEd">DepEd K-12</option>
                      <option value="College_OSA">College / OSA</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-white/40 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setShowAddStaffModal(false)}
                    className="px-4 py-2 rounded-xl neu-pill text-xs font-bold text-slate-600 dark:text-slate-300 btn-tactile"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingStaff}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-sky-500/25 transition-all btn-tactile"
                  >
                    {submittingStaff ? 'Creating...' : 'Create Account'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
