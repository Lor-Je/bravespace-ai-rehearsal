import React from 'react';

interface BraveSpaceLogoProps {
  className?: string;
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
  animated?: boolean;
}

/**
 * Minimalist Official BraveSpace AI Emblem:
 * Pure geometric Liquid Glass aesthetic — soft orbital arc, minimalist shield crest,
 * abstract comforting embrace, tiny heart accent, and a single cradling sweep underneath.
 * Engineered to stay razor-sharp from 16px favicon to 120px hero medallion.
 */
export const BraveSpaceLogo: React.FC<BraveSpaceLogoProps> = ({
  className = '',
  size = 40,
  showWordmark = false,
  subtitle,
  animated = false,
}) => {
  const uid = React.useId().replace(/:/g, '');

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${animated ? 'drop-shadow-[0_8px_22px_rgba(14,165,233,0.28)]' : ''}`}
        aria-label="BraveSpace AI Official Emblem"
      >
        <defs>
          <linearGradient id={`bsm-cyan-${uid}`} x1="14" y1="14" x2="106" y2="106" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2DD4BF" />
            <stop offset="55%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
          <linearGradient id={`bsm-indigo-${uid}`} x1="18" y1="26" x2="104" y2="96" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
          <linearGradient id={`bsm-fill-${uid}`} x1="60" y1="22" x2="60" y2="88" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#6366F1" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* 1. Single Delicate Orbital Halo Arc */}
        <path
          d="M 22 80 A 44 44 0 1 1 88 94"
          stroke={`url(#bsm-indigo-${uid})`}
          strokeWidth="3.2"
          strokeLinecap="round"
          opacity="0.45"
        />

        {/* 2. Minimalist Rounded-Apex Shield Crest */}
        <path
          d="M 60 22 C 69 29, 79 32, 88 33.5 L 88 57 C 88 73, 76 84, 60 90 C 44 84, 32 73, 32 57 L 32 33.5 C 41 32, 51 29, 60 22 Z"
          fill={`url(#bsm-fill-${uid})`}
          stroke={`url(#bsm-cyan-${uid})`}
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* 3. Abstract Comforting Embrace (2 pure minimalist figures) */}
        {/* Comforting figure (outer gentle arc + head) */}
        <circle cx="54.5" cy="45" r="5" fill={`url(#bsm-cyan-${uid})`} />
        <path
          d="M 46 72 C 42 62, 46 53, 55 54 C 61 54.5, 65 58, 69 61"
          stroke={`url(#bsm-cyan-${uid})`}
          strokeWidth="4.4"
          strokeLinecap="round"
        />

        {/* Protected student figure (nested calm curve + head) */}
        <circle cx="65.5" cy="54" r="4.2" fill={`url(#bsm-indigo-${uid})`} />
        <path
          d="M 55 74 C 57 65, 64 62, 70 67 C 72.5 69, 73 72, 72 75"
          stroke={`url(#bsm-indigo-${uid})`}
          strokeWidth="4.2"
          strokeLinecap="round"
        />

        {/* 4. Minimal Floating Heart Accent */}
        <path
          d="M 76.5 47.5 C 76.5 45.2, 73.2 44.8, 73.2 47.1 C 73.2 49, 76.5 51.4, 76.5 51.4 C 76.5 51.4, 79.8 49, 79.8 47.1 C 79.8 44.8, 76.5 45.2, 76.5 47.5 Z"
          fill="#2DD4BF"
        />

        {/* 5. Single Silky Cradling Hand Sweep Underneath */}
        <path
          d="M 22 86 C 32 77, 45 81, 58 86 C 72 91, 86 87, 98 74 C 101 71, 104 74, 100 79 C 89 93, 72 101, 52 97 C 39 94.5, 29 91, 22 86 Z"
          fill={`url(#bsm-cyan-${uid})`}
        />
      </svg>

      {showWordmark && (
        <div>
          <div className="flex items-center gap-0.5 leading-none tracking-tight">
            <span className="font-extrabold text-sm sm:text-base text-cyan-500 dark:text-cyan-400">
              Brave
            </span>
            <span className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
              Space
            </span>
            <span className="font-extrabold text-sm sm:text-base text-indigo-500 dark:text-indigo-400 ml-1">
              AI
            </span>
          </div>
          {subtitle && (
            <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold tracking-wide mt-0.5">
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
