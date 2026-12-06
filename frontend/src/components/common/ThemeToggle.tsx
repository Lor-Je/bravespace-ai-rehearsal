import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { Sun, Moon } from 'lucide-react';

interface ThemeToggleProps {
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  className = '',
}) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      onClick={toggleTheme}
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={`group relative inline-flex items-center w-[62px] h-[32px] p-[3px] rounded-full transition-all duration-500 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/60 shrink-0 cursor-pointer overflow-hidden ${
        isDark
          ? 'bg-gradient-to-r from-[#0B1120] via-[#172554] to-[#1E1B4B] border border-sky-400/30 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_4px_14px_rgba(14,165,233,0.22)]'
          : 'bg-gradient-to-r from-sky-300 via-sky-200 to-amber-100 border border-white/90 shadow-[inset_0_2px_5px_rgba(14,165,233,0.25),0_4px_12px_rgba(15,23,42,0.08)]'
      } ${className}`}
    >
      {/* Night Stars (fade & scale in when dark) */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-2 top-1.5 w-1 h-1 rounded-full bg-sky-200 transition-all duration-500 ${
          isDark ? 'opacity-90 scale-100 animate-pulse' : 'opacity-0 scale-0 -translate-y-2'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-4 bottom-2 w-1.5 h-1.5 rounded-full bg-indigo-200/90 transition-all duration-500 delay-75 ${
          isDark ? 'opacity-80 scale-100' : 'opacity-0 scale-0 translate-y-2'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-6 top-2.5 w-0.5 h-0.5 rounded-full bg-white transition-all duration-500 delay-100 ${
          isDark ? 'opacity-90 scale-100' : 'opacity-0 scale-0'
        }`}
      />

      {/* Day Soft Clouds (fade & slide out when dark) */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-2.5 top-2 w-3.5 h-1.5 rounded-full bg-white/85 blur-[0.3px] transition-all duration-500 ${
          isDark ? 'opacity-0 translate-x-3 scale-75' : 'opacity-90 translate-x-0 scale-100'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-4 bottom-1.5 w-2.5 h-1.5 rounded-full bg-white/75 transition-all duration-500 delay-75 ${
          isDark ? 'opacity-0 translate-x-4 scale-75' : 'opacity-80 translate-x-0 scale-100'
        }`}
      />

      {/* Spring-Gliding Liquid Glass Thumb */}
      <span
        className={`relative z-10 w-[26px] h-[26px] rounded-full flex items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          isDark
            ? 'translate-x-[30px] bg-gradient-to-br from-slate-700 via-slate-800 to-indigo-950 border border-sky-300/40 shadow-[0_2px_10px_rgba(56,189,248,0.45),inset_0_1px_1px_rgba(255,255,255,0.28)]'
            : 'translate-x-0 bg-gradient-to-br from-amber-300 via-amber-400 to-orange-400 border border-white/90 shadow-[0_2px_10px_rgba(245,158,11,0.5),inset_0_1px_2px_rgba(255,255,255,0.9)]'
        }`}
      >
        <Sun
          className={`w-3.5 h-3.5 text-white absolute transition-all duration-500 ${
            isDark ? 'opacity-0 rotate-90 scale-50' : 'opacity-100 rotate-0 scale-100'
          }`}
        />
        <Moon
          className={`w-3.5 h-3.5 text-sky-200 absolute transition-all duration-500 ${
            isDark ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-50'
          }`}
        />
      </span>
    </button>
  );
};
