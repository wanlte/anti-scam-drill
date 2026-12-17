import type { ReactNode } from 'react';
import { AlertTriangle, Check, Info } from 'lucide-react';
import { cn } from './cn';

export type BadgeTone = 'danger' | 'warning' | 'safe' | 'gold' | 'neutral';

const TONE: Record<BadgeTone, string> = {
  danger: 'border-[var(--danger)]/60 bg-[var(--danger-soft)] text-[var(--danger)]',
  warning: 'border-[var(--warning)]/60 bg-[var(--gold-soft)] text-[var(--warning)]',
  safe: 'border-[var(--safe)]/60 bg-[var(--safe-soft)] text-[var(--safe)]',
  gold: 'border-[var(--gold)]/60 bg-[var(--gold-soft)] text-[var(--gold)]',
  neutral: 'border-[var(--night-line)] bg-[var(--night-2)] text-[var(--moon-dim)]',
};

const ICON: Partial<Record<BadgeTone, ReactNode>> = {
  danger: <AlertTriangle className="h-3 w-3" aria-hidden />,
  warning: <AlertTriangle className="h-3 w-3" aria-hidden />,
  safe: <Check className="h-3 w-3" aria-hidden />,
  gold: <Info className="h-3 w-3" aria-hidden />,
};

export interface BadgeProps {
  tone?: BadgeTone;
  dot?: boolean;
  count?: number;
  children?: ReactNode;
  className?: string;
}

/** 静态五档语义 pill，server-component 友好（非色线索由图标/圆点提供）。 */
export function Badge({ tone = 'neutral', dot = false, count, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[var(--radius)] border px-1.5 py-0.5 text-xs leading-none font-medium',
        TONE[tone],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />}
      {!dot && ICON[tone]}
      {children}
      {typeof count === 'number' && <span className="tabular font-mono">{count}</span>}
    </span>
  );
}
