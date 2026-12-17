'use client';

import { cn } from './cn';

// 移植自 lucian #014 To-do checklist (MIT) 并玄弈化：
// 移除删除线；不显示完成进度环（止血页禁计分）；已办 = 序数变 --safe + 「已办·HH:MM」。

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
  at?: string;
  hint?: string;
}

export interface ChecklistProps {
  items: ChecklistItem[];
  onToggle?: (id: string, next: boolean) => void;
  readOnly?: boolean;
  className?: string;
}

export function Checklist({ items, onToggle, readOnly = false, className }: ChecklistProps) {
  return (
    <ol className={cn('flex flex-col gap-2', className)}>
      {items.map((item, index) => (
        <li key={item.id}>
          <button
            type="button"
            aria-pressed={item.done}
            disabled={readOnly}
            onClick={() => onToggle?.(item.id, !item.done)}
            className={cn(
              'flex w-full items-start gap-3 rounded-[var(--radius)] border px-3 py-3 text-left transition-[background-color,border-color] duration-[var(--dur-tap)] ease-out',
              item.done
                ? 'border-[var(--safe)]/40 bg-[var(--safe-soft)]'
                : 'border-[var(--night-line)] bg-[var(--night-1)] hover:border-[var(--moon-faint)]',
              readOnly && 'cursor-default',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'tabular mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-xs',
                item.done
                  ? 'border-[var(--safe)] text-[var(--safe)]'
                  : 'border-[var(--moon-faint)] text-[var(--moon-dim)]',
              )}
            >
              {item.done ? '✓' : index + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span
                className={cn(
                  'block text-sm leading-relaxed',
                  item.done ? 'text-[var(--moon)]' : 'text-[var(--moon)]',
                )}
              >
                {item.label}
              </span>
              {item.hint && <span className="mt-1 block text-xs text-[var(--moon-dim)]">{item.hint}</span>}
              {item.done && item.at && (
                <span className="mt-1 block text-xs text-[var(--safe)]">已办·{item.at}</span>
              )}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
