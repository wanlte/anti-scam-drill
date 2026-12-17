import { cn } from './cn';

/** 单条进度轨：--night-2 轨道 + --gold 填充；tabular 定宽。server-component 友好。 */
export function ProgressBar({
  current,
  total,
  label,
  showCount = true,
  valueText,
  className,
}: {
  current: number;
  total: number;
  label?: string;
  showCount?: boolean;
  /** 读屏用的语义进度，如「第 3 / 10 题」。 */
  valueText?: string;
  className?: string;
}) {
  const safeTotal = Math.max(1, total);
  const done = Math.min(Math.max(current, 0), safeTotal);
  const pct = (done / safeTotal) * 100;
  return (
    <div className={cn('flex items-center gap-3', className)}>
      {label && (
        <span className="shrink-0 text-xs tracking-wide text-[var(--moon-dim)]">{label}</span>
      )}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={safeTotal}
        aria-valuenow={done}
        aria-valuetext={valueText}
        aria-label={label ?? '进度'}
        className="relative h-1 flex-1 overflow-hidden rounded-[var(--radius)] bg-[var(--night-2)]"
      >
        <div
          className="h-full bg-[var(--gold)] transition-[width] duration-[var(--dur-page)] ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
      {showCount && (
        <span className="tabular shrink-0 font-mono text-xs text-[var(--moon-faint)]">
          {current + 1}/{total}
        </span>
      )}
    </div>
  );
}
