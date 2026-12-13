'use client';

import { useState, useCallback, useEffect } from 'react';
import type { DialogueRhythm } from '@/lib/psychology/types';
import { TypingIndicator } from './TypingIndicator';

interface MultiBubbleProps {
  text: string;
  rhythm: DialogueRhythm;
  onDone?: () => void;
}

/**
 * 将长消息拆分为多个短句气泡，依次显示，模拟真人打字节奏。
 * 使用 rhythm.parts 和 rhythm.delays 控制每句的显示。
 * 每句之前显示 TypingIndicator，延迟结束后显示文字。
 */
export function MultiBubble({ text, rhythm, onDone }: MultiBubbleProps) {
  // If rhythm says not to split, or parts are empty, show the whole text at once
  if (!rhythm.splitIntoMultiple || rhythm.parts.length === 0) {
    return (
      <div className="px-3 py-2">
        <span>{text}</span>
      </div>
    );
  }

  return <SplitView parts={rhythm.parts} delays={rhythm.delays} onDone={onDone} />;
}

interface SplitViewProps {
  parts: string[];
  delays: number[];
  onDone?: () => void;
}

function SplitView({ parts, delays, onDone }: SplitViewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showingText, setShowingText] = useState(false);

  const handleTypingDone = useCallback(() => {
    // Typing indicator finished → show the text bubble
    setShowingText(true);
  }, []);

  const handleBubbleDone = useCallback(() => {
    // Current bubble has been shown → move to next or finish
    if (currentIndex < parts.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setShowingText(false);
    } else {
      onDone?.();
    }
  }, [currentIndex, parts.length, onDone]);

  // Get the delay for the current part, default to 800ms
  const currentDelay = delays[currentIndex] ?? 800;

  if (!showingText) {
    return (
      <div className="flex flex-col gap-1">
        {/* Show already-completed parts */}
        {parts.slice(0, currentIndex).map((part, i) => (
          <div key={i} className="px-3 py-2 bg-neutral-100 rounded-lg text-sm">
            {part}
          </div>
        ))}
        {/* Show typing indicator for current part */}
        <TypingIndicator delay={currentDelay} onDone={handleTypingDone} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      {/* Show already-completed parts */}
      {parts.slice(0, currentIndex).map((part, i) => (
        <div key={i} className="px-3 py-2 bg-neutral-100 rounded-lg text-sm">
          {part}
        </div>
      ))}
      {/* Show current part as a bubble, then auto-advance */}
      <TextBubble text={parts[currentIndex]} onDone={handleBubbleDone} />
    </div>
  );
}

interface TextBubbleProps {
  text: string;
  onDone?: () => void;
}

function TextBubble({ text, onDone }: TextBubbleProps) {
  // Show the text immediately, then call onDone after a short display time
  // to allow the user to read before the next part appears
  useEffect(() => {
    // Schedule auto-advance after reading time (proportional to text length)
    const readTime = Math.max(600, text.length * 50);
    const timer = setTimeout(() => {
      onDone?.();
    }, readTime);
    return () => clearTimeout(timer);
  }, [text, onDone]);

  return (
    <div className="px-3 py-2 bg-neutral-100 rounded-lg text-sm">
      {text}
    </div>
  );
}
