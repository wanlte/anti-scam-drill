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
    <div className="flex items-center gap-1 px-3 py-2" aria-label="对方正在输入">
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--moon-faint)]" style={{ animationDelay: '0ms' }} />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--moon-faint)]" style={{ animationDelay: '150ms' }} />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--moon-faint)]" style={{ animationDelay: '300ms' }} />
    </div>
  );
}
