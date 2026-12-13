'use client';

import { useEffect, useState } from 'react';

interface TypingIndicatorProps {
  delay: number;
  onDone?: () => void;
}

export function TypingIndicator({ delay, onDone }: TypingIndicatorProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      onDone?.();
    }, delay);
    return () => clearTimeout(timer);
  }, [delay, onDone]);

  if (!visible) return null;

  return (
    <div className="flex items-center gap-1 px-3 py-2">
      <span className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
      <span className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
      <span className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
    </div>
  );
}
