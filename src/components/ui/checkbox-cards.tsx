'use client';

import type { ReactNode } from 'react';
import { cn } from './cn';

// 与 RadioCards 同构的多选卡片：暗底 + 金色选中边。
// 用原生 checkbox 保留 Tab/Space 键盘操作与读屏语义；视觉层用 label 包裹。

export interface CheckboxCardOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface CheckboxCardsProps {
  options: CheckboxCardOption[];
  /** 已选 value 集合 */
  values?: string[];
  onChange?: (values: string[]) => void;
  label?: string;
  className?: string;
}

export function CheckboxCards({
  options,
  values = [],
  onChange,
  label,
  className,
}: CheckboxCardsProps) {
  const selected = new Set(values);

  function toggle(value: string, checked: boolean) {
    const next = new Set(selected);
    if (checked) next.add(value);
    else next.delete(value);
    // 按选项顺序回传，避免点击顺序影响答案数组的稳定性。
    onChange?.(options.filter(option => next.has(option.value)).map(option => option.value));
  }

  return (
    <div
      role="group"
      aria-label={label}
      className={cn('flex flex-col gap-2', className)}
    >
      {options.map(option => {
        const checked = selected.has(option.value);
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
              type="checkbox"
              value={option.value}
              checked={checked}
              disabled={option.disabled}
              onChange={event => toggle(option.value, event.target.checked)}
              className="sr-only"
            />
            <span
              aria-hidden
              className={cn(
                'mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border',
                checked ? 'border-[var(--gold)] bg-[var(--gold)]' : 'border-[var(--moon-faint)]',
              )}
            >
              {checked && <span className="text-[10px] leading-none text-[var(--night-0)]">✓</span>}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 text-sm leading-relaxed text-[var(--moon)]">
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
