import React from 'react';
import { Bot, Sparkles } from 'lucide-react';

interface TypingIndicatorProps {
  label?: string;
  sublabel?: string;
}

export const TypingIndicator: React.FC<TypingIndicatorProps> = ({
  label = 'BraveSpace AI Companion',
  sublabel = 'drafting trauma-informed response...',
}) => {
  return (
    <div className="flex flex-col items-start animate-fade-in my-2">
      {/* Header with Bot Avatar & Status */}
      <div className="flex items-center gap-2 mb-1.5 pl-1">
        <div className="relative flex items-center justify-center">
          <div className="p-1 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shadow-glow-emerald">
            <Bot className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 animate-pulse" />
          </div>
          <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
        </div>
        <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1 font-display">
          {label}
          <Sparkles className="w-2.5 h-2.5 text-emerald-500 animate-spin" style={{ animationDuration: '4s' }} />
        </span>
        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono italic">
          {sublabel}
        </span>
      </div>

      {/* Animated Bouncing Bubble */}
      <div className="p-3.5 px-4 rounded-2xl rounded-tl-none bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-300/80 dark:border-emerald-500/40 text-emerald-950 dark:text-emerald-200 flex items-center gap-3 shadow-sm dark:shadow-pro-sm backdrop-blur-md">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-typing-1 shadow-glow-emerald" />
          <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-typing-2 shadow-glow-emerald" />
          <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-typing-3 shadow-glow-emerald" />
        </div>
        <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300/90 font-mono tracking-wide">
          BraveSpace AI is typing...
        </span>
      </div>
    </div>
  );
};
