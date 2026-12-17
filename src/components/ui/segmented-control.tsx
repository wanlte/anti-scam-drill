'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from './cn';

// 移植自 lucian #416 Tabs (MIT)：分段指示器 + roving tabindex + 方向键。
// 玄弈化：选中 --gold-soft 底 + --gold 字；轨 --night-line；指示器 180ms ease-out。

export interface SegmentedItem {
  value: string;
  label: string;
  icon?: ReactNode;
}

export interface SegmentedControlProps {
  items: SegmentedItem[];
  value: string;
  onChange: (value: string) => void;
  label: string;
  variant?: 'chip' | 'track';
  className?: string;
}

export function SegmentedControl({
  items,
  value,
  onChange,
  label,
  variant = 'track',
  className,
}: SegmentedControlProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  const measure = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const active = list.querySelector<HTMLElement>('[data-active="true"]');
    if (!active) return;
    setIndicator({ left: active.offsetLeft, width: active.offsetWidth });
  }, []);

  useEffect(() => {
    measure();
    const list = listRef.current;
    if (!list) return;
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [measure, value, items.length]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = items.findIndex((i) => i.value === value);
    if (idx < 0) return;
    let next = idx;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (idx + 1) % items.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (idx - 1 + items.length) % items.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    else return;
    e.preventDefault();
    onChange(items[next].value);
    const list = listRef.current;
    const target = list?.querySelector<HTMLElement>(`[data-value="${items[next].value}"]`);
    target?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn(
        'relative inline-flex max-w-full rounded-[var(--radius)] border border-[var(--night-line)]',
        variant === 'chip' ? 'gap-1 border-0 bg-transparent p-0' : 'gap-0 bg-[var(--night-1)] p-1',
        className,
      )}
    >
      {indicator && variant === 'track' && (
        <span
          aria-hidden
          className="absolute top-1 bottom-1 rounded-[var(--radius)] bg-[var(--gold-soft)] transition-[left,width] duration-[var(--dur-shift)] ease-out"
          style={{ left: indicator.left, width: indicator.width }}
        />
      )}
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            data-value={item.value}
            data-active={active}
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.value)}
            className={cn(
              'relative z-10 inline-flex h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[var(--radius)] px-3 text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color] duration-[var(--dur-shift)] ease-out',
              active ? 'text-[var(--gold)]' : 'text-[var(--moon-dim)] hover:text-[var(--moon)]',
              variant === 'chip' && active && 'bg-[var(--gold-soft)]',
              variant === 'chip' && !active && 'border border-transparent hover:border-[var(--night-line)]',
            )}
          >
            {item.icon}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
