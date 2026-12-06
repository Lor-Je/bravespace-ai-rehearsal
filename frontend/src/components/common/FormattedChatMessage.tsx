import React from 'react';
import { TypewriterText } from './TypewriterText';

interface FormattedChatMessageProps {
  text: string;
  isAI?: boolean;
  isStudent?: boolean;
  isCounselor?: boolean;
  isTyping?: boolean;
  onTick?: () => void;
  onComplete?: () => void;
}

const BULLET_REGEX = /^[•\-\*–—\u2022\u25cf\u25cb\u25aa\u25b8\u2713\u2714]\s+|^\d+[\.\)]\s+/;

export const FormattedChatMessage: React.FC<FormattedChatMessageProps> = ({
  text,
  isAI = false,
  isStudent = false,
  isCounselor = false,
  isTyping = false,
  onTick,
  onComplete,
}) => {
  // If actively typing, stream the text smoothly
  if (isTyping) {
    return (
      <div className="text-xs sm:text-[13px] leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
        <TypewriterText
          text={text}
          speed={14}
          isActive={true}
          onTick={onTick}
          onComplete={onComplete}
        />
      </div>
    );
  }

  // Parse inline bold markdown: **text** -> <strong>
  const renderInlineFormatted = (rawText: string) => {
    const parts = rawText.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className={`font-bold tracking-wide ${isCounselor ? 'text-white' : 'text-slate-950 dark:text-white'}`}>
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  // Helper to split a monolithic paragraph into comfortable 2-sentence digestible chunks
  const formatParagraphBlocks = (raw: string): string[] => {
    // If raw already has paragraph breaks, respect them
    const explicitParagraphs = raw.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
    if (explicitParagraphs.length > 1) {
      return explicitParagraphs;
    }

    // Otherwise, split large single block at sentence endings (., !, ?) into groups of 2 sentences
    const sentences = raw.match(/[^.!?]+[.!?]+(\s+|$)/g) || [raw];
    if (sentences.length <= 2) return [raw.trim()];

    const chunks: string[] = [];
    let currentChunk = '';
    let count = 0;

    for (const s of sentences) {
      currentChunk += s;
      count++;
      if (count >= 2) {
        chunks.push(currentChunk.trim());
        currentChunk = '';
        count = 0;
      }
    }
    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }

    return chunks.length > 0 ? chunks : [raw.trim()];
  };

  // For Student messages, keep it simple and clean
  if (isStudent) {
    return (
      <p className="text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap">
        {text}
      </p>
    );
  }

  const paragraphBlocks = formatParagraphBlocks(text);

  return (
    <div className={`space-y-2.5 text-xs sm:text-[13px] leading-relaxed ${isCounselor ? 'text-white' : 'text-slate-800 dark:text-slate-200'}`}>
      {paragraphBlocks.map((block, pIdx) => {
        // Check if block contains bullet points
        const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
        const hasBullets = lines.some(l => BULLET_REGEX.test(l));

        if (hasBullets) {
          return (
            <div key={pIdx} className="space-y-2 my-2.5">
              {lines.map((line, lIdx) => {
                const isBullet = BULLET_REGEX.test(line);
                const cleanLine = line.replace(BULLET_REGEX, '');

                if (isBullet) {
                  return (
                    <div
                      key={lIdx}
                      className="flex items-start gap-3 p-3 px-3.5 rounded-xl bg-white/95 dark:bg-slate-900/70 border border-emerald-200/90 dark:border-slate-700/60 shadow-sm transition-all hover:border-emerald-500/50 text-slate-800 dark:text-slate-200"
                    >
                      <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 mt-1.5 shrink-0 shadow-glow-emerald" />
                      <div className="text-xs sm:text-[13px] text-slate-800 dark:text-slate-200 leading-relaxed flex-1">
                        {renderInlineFormatted(cleanLine)}
                      </div>
                    </div>
                  );
                }

                return (
                  <p key={lIdx} className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed">
                    {renderInlineFormatted(line)}
                  </p>
                );
              })}
            </div>
          );
        }

        // Standard paragraph block with visual hierarchy
        return (
          <p
            key={pIdx}
            className={`text-xs sm:text-[13px] leading-relaxed ${
              isCounselor
                ? pIdx === 0
                  ? 'text-white font-semibold'
                  : 'text-sky-50/95 font-normal'
                : pIdx === 0
                ? 'text-slate-950 dark:text-white font-bold text-[13.5px]'
                : 'text-slate-700 dark:text-slate-300 font-medium'
            }`}
          >
            {renderInlineFormatted(block)}
          </p>
        );
      })}
    </div>
  );
};
