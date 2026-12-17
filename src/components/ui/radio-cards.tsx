'use client';

import { useId, type ReactNode } from 'react';
import { cn } from './cn';

// 移植自 lucian #015 Plan radio cards (MIT)：radiogroup + 选中边 --gold-soft。
// 用原生 radio 保留方向键/屏幕阅读器语义。

export interface RadioCardOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface RadioCardsProps {
  options: RadioCardOption[];
  value?: string;
  onChange?: (value: string) => void;
  name?: string;
  label?: string;
  columns?: 1 | 2 | 3;
  className?: string;
}

export function RadioCards({
  options,
  value,
  onChange,
  name,
  label,
  columns = 1,
  className,
}: RadioCardsProps) {
  const uid = useId();
  const groupName = name ?? `radio-${uid}`;
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        'grid gap-2',
        columns === 2 && 'grid-cols-2',
        columns === 3 && 'grid-cols-3',
        className,
      )}
    >
      {options.map((option) => {
        const checked = option.value === value;
        return (
          <label
            key={option.value}
            className={cn(
              'flex min-w-0 cursor-pointer items-start gap-3 rounded-[var(--radius)] border px-3 py-3 transition-[background-color,border-color] duration-[var(--dur-tap)] ease-out',
              checked
                ? 'border-[var(--gold)] bg-[var(--gold-soft)]'
                : 'border-[var(--night-line)] bg-[var(--night-1)] hover:border-[var(--moon-faint)]',
              option.disabled && 'cursor-not-allowed opacity-50',
            )}
          >
            <input
              type="radio"
              name={groupName}
              value={option.value}
              checked={checked}
              disabled={option.disabled}
              onChange={() => onChange?.(option.value)}
              className="sr-only"
            />
            <span
              aria-hidden
              className={cn(
                'mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                checked ? 'border-[var(--gold)]' : 'border-[var(--moon-faint)]',
              )}
            >
              {checked && <span className="h-2 w-2 rounded-full bg-[var(--gold)]" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 text-sm leading-relaxed text-[var(--moon)]">
                {option.icon}
                {option.label}
              </span>
              {option.description && (
                <span className="mt-1 block text-xs leading-relaxed text-[var(--moon-dim)]">
                  {option.description}
                </span>
              )}
            </span>
          </label>
        );
      })}
    </div>
  );
}
