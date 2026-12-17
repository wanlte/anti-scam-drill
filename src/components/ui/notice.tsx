import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { cn } from './cn';

export type NoticeTone = 'danger' | 'warning' | 'safe' | 'info';

const TONE: Record<NoticeTone, string> = {
  danger: 'border-[var(--danger)]/50 border-l-4 border-l-[var(--danger)] bg-[var(--danger-soft)] text-[var(--moon)]',
  warning: 'border-[var(--warning)]/40 bg-[var(--night-1)] text-[var(--moon)]',
  safe: 'border-[var(--safe)]/50 border-l-4 border-l-[var(--safe)] bg-[var(--safe-soft)] text-[var(--moon)]',
  info: 'border-[var(--night-line)] bg-[var(--night-1)] text-[var(--moon-dim)]',
};

const ICON: Record<NoticeTone, ReactNode> = {
  danger: <AlertTriangle className="h-4 w-4 text-[var(--danger)]" aria-hidden />,
  warning: <AlertTriangle className="h-4 w-4 text-[var(--warning)]" aria-hidden />,
  safe: <CheckCircle2 className="h-4 w-4 text-[var(--safe)]" aria-hidden />,
  info: <Info className="h-4 w-4 text-[var(--moon-dim)]" aria-hidden />,
};

export function Notice({
  tone = 'info',
  title,
  children,
  action,
  className,
}: {
  tone?: NoticeTone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-3 rounded-[var(--radius)] border px-4 py-3 text-sm leading-relaxed',
        TONE[tone],
        className,
      )}
    >
      <span className="mt-0.5 shrink-0">{ICON[tone]}</span>
      <div className="min-w-0 flex-1">
        {title && <p className="font-medium text-[var(--moon)]">{title}</p>}
        {children && <div className={cn(title ? 'mt-1' : undefined, 'text-[var(--moon-dim)]')}>{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
