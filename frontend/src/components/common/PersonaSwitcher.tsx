import React, { useState } from 'react';
import { UserRole, User } from '../../types';
import { Shield, GraduationCap, School, Check, ChevronDown, Users, Briefcase } from 'lucide-react';

interface PersonaSwitcherProps {
  currentRole: UserRole;
  currentUser: User | null;
  onSelectRole: (role: UserRole, email?: string, password?: string) => void;
}

export const PersonaSwitcher: React.FC<PersonaSwitcherProps> = ({
  currentRole,
  currentUser,
  onSelectRole,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const personas = [
    {
      id: 'student',
      role: 'Student' as UserRole,
      title: 'Anonymous Student Intake',
      subtitle: 'University of Cebu Zero-Data Intake & Tracker',
      dept: 'Public Portal',
      badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-400/40',
      icon: GraduationCap,
      email: '',
      password: '',
    },
    {
      id: 'k12',
      role: 'Counselor' as UserRole,
      title: 'Maria Corazon Dela Cruz, RGC',
      subtitle: 'UC Main Campus • Child Protection Committee',
      dept: 'UC Main CPC',
      badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-400/40',
      icon: School,
      email: 'counselor.k12@bravespace.edu',
      password: 'CounselorPass123!',
    },
    {
      id: 'osa',
      role: 'Counselor' as UserRole,
      title: 'Prof. Ronald Mendoza',
      subtitle: 'UC Banilad & LM • Office of Student Affairs',
      dept: 'UC Banilad OSA',
      badgeClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-400/40',
      icon: Briefcase,
      email: 'counselor.osa@bravespace.edu',
      password: 'CounselorPass123!',
    },
    {
      id: 'admin',
      role: 'Admin' as UserRole,
      title: 'Dr. Alicia Santos',
      subtitle: 'University of Cebu System Administrator',
      dept: 'UC System Admin',
      badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/40',
      icon: Shield,
      email: 'admin@bravespace.edu',
      password: 'AdminPass123!',
    },
  ];

  const currentPersona = personas.find((p) => {
    if (currentRole === 'Student') return p.role === 'Student';
    if (currentRole === 'Admin') return p.role === 'Admin';
    if (currentRole === 'Counselor') {
      if (currentUser?.department === 'College_OSA') return p.id === 'osa';
      return p.id === 'k12';
    }
    return false;
  }) || personas[0];

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-pro-surface hover:bg-pro-surfaceHover border border-pro-border text-xs font-semibold text-[var(--text-primary)] transition-all shadow-sm btn-tactile group"
      >
        <div className="flex items-center gap-2 text-left">
          <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
          <span className="font-bold text-[var(--text-primary)] hidden sm:inline truncate max-w-[170px]">
            {currentPersona.title}
          </span>
          <span className={`text-[10px] px-2 py-0.5 rounded border font-mono font-bold ${currentPersona.badgeClass}`}>
            {currentPersona.dept}
          </span>
        </div>
        <ChevronDown className={`w-3.5 h-3.5 text-sky-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/10 backdrop-blur-[1px] animate-fade-in transition-opacity"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-80 rounded-2xl pro-card-elevated border border-pro-border shadow-pro-lg p-2 z-50 animate-dropdown">
            <div className="px-3 py-2 border-b border-pro-border mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-sky-500" />
                Select Persona Role
              </span>
              <span className="text-[10px] text-sky-500 font-bold font-mono">
                UC SYSTEM
              </span>
            </div>

            <div className="space-y-1">
              {personas.map((persona) => {
                const Icon = persona.icon;
                const isSelected =
                  currentRole === persona.role &&
                  (persona.role !== 'Counselor' ||
                    (persona.id === 'osa' && currentUser?.department === 'College_OSA') ||
                    (persona.id === 'k12' && currentUser?.department !== 'College_OSA'));

                return (
                  <button
                    key={persona.id}
                    onClick={() => {
                      onSelectRole(persona.role, persona.email, persona.password);
                      setIsOpen(false);
                    }}
                    className={`w-full p-2.5 rounded-xl text-left transition-all flex items-start gap-3 btn-tactile ${
                      isSelected
                        ? 'bg-sky-500/10 border border-sky-400/50'
                        : 'hover:bg-pro-surface border border-transparent'
                    }`}
                  >
                    <div className={`p-2 rounded-xl shrink-0 ${isSelected ? 'bg-sky-600 text-white' : 'bg-pro-surface text-[var(--text-muted)]'}`}>
                      <Icon className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-xs text-[var(--text-primary)] truncate">
                          {persona.title}
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-sky-500 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] leading-tight mt-0.5 truncate font-medium">
                        {persona.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
