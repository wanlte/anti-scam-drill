import type { ReactNode } from 'react';
import { cn } from './cn';

export type StampTone = 'gold' | 'moon';

/** 玄弈独有母题「金色光纹章」（旧 .stamp 换玄弈载体），server-component 友好。 */
export function Stamp({
  children,
  tone = 'gold',
  rotate = -2,
  className,
}: {
  children: ReactNode;
  tone?: StampTone;
  rotate?: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'stamp inline-flex items-center',
        tone === 'moon' &&
          'border-[var(--moon-faint)] bg-[var(--night-2)] text-[var(--moon-dim)]',
        className,
      )}
      style={rotate ? { transform: `rotate(${rotate}deg)` } : undefined}
    >
      {children}
    </span>
  );
}
