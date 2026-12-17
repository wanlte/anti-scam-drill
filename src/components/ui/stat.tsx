'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from './cn';

// 移植自 lucian #426 Stats count-up (MIT)：进入视口 220ms 滚到终值，只跑一次。
// reduced-motion 直接终值；tabular 定宽。

export interface StatProps {
  label: string;
  value: number | string;
  unit?: string;
  prefix?: string;
  tone?: 'default' | 'gold' | 'danger' | 'safe' | 'warning';
  hint?: string;
  className?: string;
}

const TONE = {
  default: 'text-[var(--moon)]',
  gold: 'text-[var(--gold)]',
  danger: 'text-[var(--danger)]',
  safe: 'text-[var(--safe)]',
  warning: 'text-[var(--warning)]',
} as const;

export function Stat({
  label,
  value,
  unit,
  prefix,
  tone = 'default',
  hint,
  className,
}: StatProps) {
  const numeric = typeof value === 'number' && Number.isFinite(value);
  const [display, setDisplay] = useState<number | string>(numeric ? 0 : value);
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!numeric) return;
    const el = ref.current;
    if (!el) return;
    const final = value as number;
    const run = () => {
      if (started.current) return;
      started.current = true;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setDisplay(final);
        return;
      }
      const start = performance.now();
      let raf = 0;
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / 220);
        const eased = 1 - Math.pow(1 - t, 3);
        setDisplay(Number((final * eased).toFixed(Number.isInteger(final) ? 0 : 1)));
        if (t < 1) raf = requestAnimationFrame(tick);
        else setDisplay(final);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    };
    if (!('IntersectionObserver' in window)) {
      setDisplay(final);
      return;
    }
    let cleanupRun: (() => void) | undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          cleanupRun = run();
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cleanupRun?.();
    };
  }, [numeric, value]);

  return (
    <div ref={ref} className={cn('flex flex-col gap-1', className)}>
      <span className="text-xs leading-relaxed text-[var(--moon-dim)]">{label}</span>
      <span className={cn('tabular font-serif text-2xl leading-none font-semibold', TONE[tone])}>
        {prefix}
        {display}
        {unit && <span className="ml-1 font-sans text-sm font-normal text-[var(--moon-dim)]">{unit}</span>}
      </span>
      {hint && <span className="text-xs leading-relaxed text-[var(--moon-faint)]">{hint}</span>}
    </div>
  );
}
