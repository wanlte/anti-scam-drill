'use client';

import { useCallback, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { TacticCard } from '@/data/tacticCards';
import { SIGNAL_MAP } from '@/data/signals';
import { REVERSE_FIELD_COPY as C } from '@/data/marketingCopy';

/** 反诈话术卡轮播（Lucian #339）：拖拽/上一张/下一张 + 进度条。
 *  文字层级用「字重 + 明度」双通道，字号差 2–4px，数字 tabular-nums。 */
export function TacticCarousel({ cards }: { cards: readonly TacticCard[] }) {
  const [index, setIndex] = useState(0);
  const dragX = useRef<number | null>(null);
  const total = cards.length;

  const go = useCallback(
    (next: number) => setIndex(Math.max(0, Math.min(total - 1, next))),
    [total],
  );

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragX.current = e.clientX;
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragX.current;
    dragX.current = null;
    if (start === null) return;
    const dx = e.clientX - start;
    if (dx <= -40) go(index + 1);
    else if (dx >= 40) go(index - 1);
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
  };

  const card = cards[index];
  const signalLabel = SIGNAL_MAP[card.signalId]?.label ?? card.signalId;
  const pct = total > 1 ? (index / (total - 1)) * 100 : 100;

  return (
    <section aria-labelledby="rf-tactics-title" className="rf-tactics scroll-mt-20 pt-16">
      <p className="type-eyebrow">{C.tacticsEyebrow}</p>
      <h2 id="rf-tactics-title" className="type-h2 mt-2 text-[var(--moon)]">{C.tacticsTitle}</h2>
      <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-[var(--moon-dim)]">{C.tacticsLead}</p>

      <div
        className="rf-card mt-6"
        role="group"
        aria-roledescription="卡片轮播"
        aria-label="骗子话术卡"
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { dragX.current = null; }}
        onKeyDown={onKeyDown}
      >
        {/* 计数：等宽数字 + 明度次级，11px；卡片名 15px/750；说明 13px/600——字号差 2px */}
        <div className="lv-row">
          <span className="rf-num text-[11px] font-semibold text-[var(--moon-faint)]">
            {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
          <span className="rf-ellipsis text-[11px] font-medium text-[var(--moon-faint)]">
            命中信号：{signalLabel}
          </span>
        </div>

        <p className="rf-eyebrow mt-4 text-[11px] font-semibold text-[var(--danger)]">骗子话术</p>
        <p className="mt-1 text-[15px] font-bold leading-[1.5] text-[var(--moon)]">{card.hook}</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <p className="rf-eyebrow text-[13px] font-bold text-[var(--moon-dim)]">为什么有效</p>
            <p className="mt-1 text-[13px] font-normal leading-[1.6] text-[var(--moon-dim)]">{card.why}</p>
          </div>
          <div>
            <p className="rf-eyebrow text-[13px] font-bold text-[var(--safe)]">怎么破</p>
            <p className="mt-1 text-[13px] font-normal leading-[1.6] text-[var(--moon-dim)]">{card.fix}</p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => go(index - 1)}
              disabled={index === 0}
              aria-label="上一张"
              className="rf-nav inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius)] border border-[var(--night-line)] text-[var(--moon-dim)] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              disabled={index === total - 1}
              aria-label="下一张"
              className="rf-nav inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius)] border border-[var(--night-line)] text-[var(--moon-dim)] disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <div
            className="rf-progress h-1 w-40 max-w-[45%] overflow-hidden rounded-full bg-[var(--night-2)]"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={total}
            aria-valuenow={index + 1}
            aria-label="话术卡进度"
          >
            <div className="h-full bg-[var(--ux-accent)] transition-[width] duration-200" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        第 {index + 1} 张，共 {total} 张：{card.hook}
      </p>
    </section>
  );
}
