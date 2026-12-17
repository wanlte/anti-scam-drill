import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/components/ui/cn';
import { Stamp } from '@/components/ui/stamp';

export interface ScenarioFact {
  label: string;
  value: ReactNode;
}

export interface ScenarioProfileCardProps {
  eyebrow?: string;
  title: string;
  /** 如诈骗类型、难度、场景键 */
  badge?: string;
  /** 一句话概述 */
  summary?: string;
  facts?: readonly ScenarioFact[];
  footer?: ReactNode;
  className?: string;
  /** 危险/高压场景用朱砂顶线 */
  danger?: boolean;
}

/**
 * 场景画像卡（纯 props 展示，server-component 友好）。
 * 用于把「这是什么局、目标是什么、大概怎么演」压成一张可扫读的档案卡。
 * 布局：标题/徽章在顶部，事实用 dl 行式排布，标签定宽、内容 min-w-0 换行，手机不溢出。
 */
export function ScenarioProfileCard({
  eyebrow = '场景画像',
  title,
  badge,
  summary,
  facts,
  footer,
  className,
  danger = false,
}: ScenarioProfileCardProps) {
  return (
    <article
      className={cn(
        'night-card relative flex min-w-0 flex-col gap-3 p-4 sm:p-5',
        danger && 'border-l-4 border-l-[var(--danger)]',
        className,
      )}
    >
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="type-eyebrow">{eyebrow}</p>
          <h3 className="mt-1.5 break-words text-base font-semibold leading-snug text-[var(--moon)]">
            {title}
          </h3>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {badge && <Badge tone={danger ? 'danger' : 'gold'}>{badge}</Badge>}
          <Stamp tone="moon">案卷</Stamp>
        </div>
      </div>

      {summary && (
        <p className="break-words text-pretty text-sm leading-relaxed text-[var(--moon-dim)]">
          {summary}
        </p>
      )}

      {facts && facts.length > 0 && (
        <dl className="divide-y divide-[var(--night-line)] border-t border-[var(--night-line)]">
          {facts.map(f => (
            <div key={f.label} className="flex min-w-0 flex-col gap-1 py-2.5 sm:flex-row sm:gap-3">
              <dt className="shrink-0 font-mono text-xs leading-relaxed tracking-wide text-[var(--moon-faint)] sm:w-20 sm:pt-0.5">
                {f.label}
              </dt>
              <dd className="min-w-0 flex-1 break-words text-sm leading-relaxed text-[var(--moon)]">
                {f.value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {footer && <div className="min-w-0">{footer}</div>}
    </article>
  );
}
