'use client';

import { useId, useState, type ReactNode } from 'react';
import { PlusMinus } from './morph-icon';
import { cn } from './cn';

// 移植自 lucian #044 FAQ accordion (MIT)：grid-template-rows 0fr↔1fr 展开 + plus↔minus 形变。

export interface DisclosureItem {
  id: string;
  title: ReactNode;
  content: ReactNode;
  meta?: ReactNode;
}

export interface DisclosureProps {
  items: DisclosureItem[];
  multiple?: boolean;
  defaultOpen?: string[];
  className?: string;
}

export function Disclosure({ items, multiple = true, defaultOpen = [], className }: DisclosureProps) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(defaultOpen));
  const baseId = useId();

  const toggle = (id: string) => {
    setOpen((prev) => {
      const next = new Set(multiple ? prev : []);
      if (prev.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className={cn('flex flex-col', className)}>
      {items.map((item) => {
        const isOpen = open.has(item.id);
        const btnId = `${baseId}-${item.id}-btn`;
        const panelId = `${baseId}-${item.id}-panel`;
        return (
          <div key={item.id} className="border-b border-[var(--night-line)] last:border-b-0">
            <button
              id={btnId}
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => toggle(item.id)}
              className="flex w-full items-center justify-between gap-4 py-4 text-left text-base text-[var(--moon)] transition-colors duration-[var(--dur-tap)] hover:text-[var(--moon-dim)]"
            >
              <span className="min-w-0 flex-1">
                {item.title}
                {item.meta && <span className="mt-1 block text-xs text-[var(--moon-dim)]">{item.meta}</span>}
              </span>
              <PlusMinus open={isOpen} className="shrink-0 text-[var(--moon-faint)]" />
            </button>
            <div
              id={panelId}
              role="region"
              aria-labelledby={btnId}
              className={cn(
                'grid transition-[grid-template-rows] duration-[var(--dur-shift)] ease-out',
                isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
              )}
            >
              <div className="overflow-hidden">
                <div className="pb-4 text-sm leading-relaxed text-[var(--moon-dim)]">{item.content}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
