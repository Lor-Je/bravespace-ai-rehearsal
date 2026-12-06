import React, { useState, useEffect, useRef } from 'react';

interface TypewriterTextProps {
  text: string;
  speed?: number; // ms interval
  isActive?: boolean;
  onTick?: () => void;
  onComplete?: () => void;
  className?: string;
}

export const TypewriterText: React.FC<TypewriterTextProps> = ({
  text,
  speed = 14,
  isActive = true,
  onTick,
  onComplete,
  className = '',
}) => {
  const [displayedLength, setDisplayedLength] = useState(isActive ? 0 : text.length);
  const [isTyping, setIsTyping] = useState(isActive);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (!isActive) {
      setDisplayedLength(text.length);
      setIsTyping(false);
      return;
    }

    setDisplayedLength(0);
    setIsTyping(true);

    let currentIndex = 0;
    // Dynamic adaptive pacing: longer texts type slightly faster so user is not kept waiting
    const step = text.length > 300 ? 4 : text.length > 150 ? 3 : text.length > 60 ? 2 : 1;

    timerRef.current = setInterval(() => {
      currentIndex += step;
      if (currentIndex >= text.length) {
        setDisplayedLength(text.length);
        setIsTyping(false);
        clearInterval(timerRef.current);
        onComplete?.();
      } else {
        setDisplayedLength(currentIndex);
        onTick?.();
      }
    }, speed);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [text, isActive, speed]);

  const handleSkip = () => {
    if (isTyping) {
      if (timerRef.current) clearInterval(timerRef.current);
      setDisplayedLength(text.length);
      setIsTyping(false);
      onComplete?.();
    }
  };

  const displayedText = text.slice(0, displayedLength);

  return (
    <span
      className={`relative inline ${className}`}
      onClick={handleSkip}
      title={isTyping ? "Click to reveal full message" : undefined}
    >
      <span className="whitespace-pre-wrap">{displayedText}</span>
      {isTyping && (
        <span
          className="inline-block w-1.5 h-3.5 bg-emerald-400 ml-1 rounded-sm animate-cursor align-middle shadow-glow-emerald"
          style={{ verticalAlign: 'text-bottom' }}
        />
      )}
    </span>
  );
};
