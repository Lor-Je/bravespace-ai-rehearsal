/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        pro: {
          bg: 'var(--bg-main)',
          card: 'var(--bg-card)',
          cardElevated: 'var(--bg-card-elevated)',
          cardHighlight: 'var(--bg-card-highlight)',
          surface: 'var(--bg-surface)',
          surfaceHover: 'var(--bg-surface-hover)',
          border: 'var(--border-color)',
          borderSubtle: 'var(--border-color)',
          borderStrong: 'var(--border-color-strong)',
          borderFocus: '#0284C7',
          textMuted: 'var(--text-muted)',
          textSecondary: 'var(--text-secondary)',
          textPrimary: 'var(--text-primary)',
          primary: '#0284C7',
          primaryHover: '#0369A1',
          accent: '#38BDF8',
          emerald: '#10B981',
          amber: '#F59E0B',
          rose: '#F43F5E',
          indigo: '#6366F1',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'pro-sm': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        'pro-md': '0 4px 6px -1px rgba(0, 0, 0, 0.08), 0 2px 4px -2px rgba(0, 0, 0, 0.05)',
        'pro-lg': '0 10px 15px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -4px rgba(0, 0, 0, 0.05)',
        'glow-sky': '0 2px 8px -1px rgba(2, 132, 199, 0.15)',
        'glow-emerald': '0 2px 8px -1px rgba(16, 185, 129, 0.15)',
        'glow-rose': '0 2px 8px -1px rgba(244, 63, 94, 0.15)',
        'glow-amber': '0 2px 8px -1px rgba(245, 158, 11, 0.15)',
      },
      borderRadius: {
        'xl': '0.75rem',
        '2xl': '1rem',
        '3xl': '1.25rem',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-down': {
          '0%': { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'modal-pop': {
          '0%': { opacity: '0', transform: 'scale(0.95) translateY(12px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        'dropdown': {
          '0%': { opacity: '0', transform: 'scale(0.96) translateY(-8px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        'tab-fade': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'message-pop': {
          '0%': { opacity: '0', transform: 'translateY(8px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'slide-up': 'slide-up 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'slide-down': 'slide-down 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'scale-in': 'scale-in 0.18s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'modal-pop': 'modal-pop 0.24s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'dropdown': 'dropdown 0.18s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'tab-fade': 'tab-fade 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'message-pop': 'message-pop 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      }
    },
  },
  plugins: [],
}