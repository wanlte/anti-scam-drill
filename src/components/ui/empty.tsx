import type { ReactNode } from 'react';
import { cn } from './cn';

/** 空态：孤子涟漪已熄（基准图变体）——静止同心环 + 一点将熄微光，不发散、不欢快。 */
export function Empty({
  title,
  description,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-4 rounded-[var(--radius)] border border-dashed border-[var(--night-line)] px-6 py-10 text-center',
        className,
      )}
    >
      <svg width="72" height="48" viewBox="0 0 72 48" fill="none" aria-hidden className="opacity-80">
        <circle cx="36" cy="24" r="4" fill="var(--moon-faint)" />
        <circle cx="36" cy="24" r="10" stroke="var(--night-line)" />
        <circle cx="36" cy="24" r="17" stroke="var(--night-line)" opacity="0.6" />
        <circle cx="36" cy="24" r="24" stroke="var(--night-line)" opacity="0.3" />
      </svg>
      <p className="font-serif text-base text-[var(--moon)]">{title}</p>
      {description && <p className="max-w-sm text-sm text-[var(--moon-dim)]">{description}</p>}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
