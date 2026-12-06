import React from 'react';

/**
 * Persistent Apple-inspired Liquid Mesh, Flowing Curved SVG Ribbons,
 * and Subtle Architectural Geometry Backdrop.
 */
export const GeometricBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
    >
      {/* 1. Moving Liquid Aurora Gradient Orbs */}
      <div
        className="absolute -top-32 -left-24 w-[560px] h-[560px] rounded-full blur-[110px] opacity-45 dark:opacity-30 animate-orb-a"
        style={{
          background:
            'radial-gradient(circle, rgba(56,189,248,0.65) 0%, rgba(99,102,241,0.35) 55%, transparent 75%)',
        }}
      />
      <div
        className="absolute top-[22%] -right-32 w-[620px] h-[620px] rounded-full blur-[120px] opacity-40 dark:opacity-25 animate-orb-b"
        style={{
          background:
            'radial-gradient(circle, rgba(139,92,246,0.55) 0%, rgba(14,165,233,0.32) 55%, transparent 75%)',
        }}
      />
      <div
        className="absolute -bottom-40 left-[28%] w-[580px] h-[580px] rounded-full blur-[125px] opacity-35 dark:opacity-20 animate-orb-a"
        style={{
          animationDelay: '-8s',
          background:
            'radial-gradient(circle, rgba(16,185,129,0.45) 0%, rgba(56,189,248,0.28) 55%, transparent 75%)',
        }}
      />

      {/* 2. Subtle Architectural Dot & Isometric Grid */}
      <div
        className="absolute inset-0 opacity-[0.42] dark:opacity-[0.18]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(100, 116, 139, 0.35) 1.25px, transparent 1.25px)',
          backgroundSize: '34px 34px',
        }}
      />

      {/* 3. Sweeping Apple-Style Animated Curved Lines & Geometric Primitives */}
      <svg
        className="absolute inset-0 w-full h-full opacity-70 dark:opacity-45"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="ribbonSkyIndigo" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
            <stop offset="30%" stopColor="#0EA5E9" stopOpacity="0.45" />
            <stop offset="65%" stopColor="#6366F1" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ribbonTealSky" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0" />
            <stop offset="40%" stopColor="#06B6D4" stopOpacity="0.38" />
            <stop offset="75%" stopColor="#38BDF8" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Flowing Cubic Bezier Curved Lines */}
        <path
          d="M -120 260 C 260 110, 560 460, 960 280 C 1220 160, 1380 260, 1580 180"
          stroke="url(#ribbonSkyIndigo)"
          strokeWidth="2.2"
          className="animate-curve-flow"
        />
        <path
          d="M -120 310 C 280 160, 580 510, 980 330 C 1240 210, 1400 310, 1580 230"
          stroke="url(#ribbonSkyIndigo)"
          strokeWidth="1.2"
          opacity="0.65"
        />
        <path
          d="M -100 690 C 320 530, 620 820, 1020 620 C 1260 500, 1410 640, 1580 540"
          stroke="url(#ribbonTealSky)"
          strokeWidth="2"
          className="animate-curve-flow"
          style={{ animationDuration: '28s', animationDirection: 'reverse' }}
        />

        {/* Geometric Concentric Orbital Rings (Top Right) */}
        <g className="origin-[1220px_190px] animate-spin-slow" opacity="0.42">
          <circle cx="1220" cy="190" r="145" stroke="#0EA5E9" strokeWidth="1" strokeDasharray="6 10" />
          <circle cx="1220" cy="190" r="205" stroke="#6366F1" strokeWidth="0.9" strokeDasharray="3 12" />
          <polygon
            points="1220,75 1320,132 1320,248 1220,305 1120,248 1120,132"
            stroke="#38BDF8"
            strokeWidth="1"
            opacity="0.55"
          />
        </g>

        {/* Floating Geometric Hexagon & Diamond (Bottom Left) */}
        <g className="animate-float-slow" opacity="0.38">
          <polygon
            points="180,640 250,680 250,760 180,800 110,760 110,680"
            stroke="#6366F1"
            strokeWidth="1.2"
          />
          <rect
            x="146"
            y="686"
            width="68"
            height="68"
            rx="14"
            transform="rotate(45 180 720)"
            stroke="#0EA5E9"
            strokeWidth="1.1"
          />
        </g>
      </svg>
    </div>
  );
};
