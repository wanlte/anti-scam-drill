'use client';

import Link from 'next/link';
import { useMountState } from '@/lib/hooks/useMountState';
import { loadReverseHistory } from '@/lib/reverseStorage';
import { summarizeLatestReverse } from '@/lib/reverse/summarizeLatest';
import { REVERSE_FIELD_COPY as C } from '@/data/marketingCopy';

/** 末屏成绩：读最近一局反转演练，数据维度对齐 V10：outcome 结论 + detail + 轮数/信号数/总局数/胜率；空态只引导，不造假。 */
export function ScoreShowcase() {
  const [summary] = useMountState(() => summarizeLatestReverse(loadReverseHistory()), {
    outcome: 'empty',
    headline: C.emptyTitle,
    detail: C.emptyLead,
    turns: 0,
    signals: 0,
    totalGames: 0,
    winRate: 0,
    settledAt: null,
  });

  return (
    <section aria-labelledby="rf-score-title" className="rf-score scroll-mt-20 pt-16 pb-20">
      <p className="type-eyebrow">{C.scoreEyebrow}</p>
      <h2 id="rf-score-title" className="type-h2 mt-2 text-[var(--moon)]">{C.scoreTitle}</h2>

      {summary.outcome === 'empty' ? (
        <div className="rf-card mt-6">
          <p className="text-[15px] font-bold text-[var(--moon)]">{C.emptyTitle}</p>
          <p className="mt-2 text-[13px] leading-[1.6] text-[var(--moon-dim)]">{C.emptyLead}</p>
          <Link
            href="/reverse"
            className="mt-5 inline-flex h-11 items-center rounded-[var(--radius)] bg-[var(--ux-accent)] px-5 text-[13px] font-semibold text-[var(--ux-accent-ink)]"
          >
            {C.emptyCta}
          </Link>
        </div>
      ) : (
        <div className="rf-card mt-6">
          <div className="lv-row">
            <span className="stamp">{summary.outcome === 'won' ? '诱导完成' : '被识破'}</span>
            <span className="rf-num text-[11px] font-medium text-[var(--moon-faint)]">
              {summary.settledAt ? new Date(summary.settledAt).toLocaleDateString('zh-CN') : ''}
            </span>
          </div>
          <p className="mt-4 text-[15px] font-bold leading-[1.5] text-[var(--moon)]">{summary.headline}</p>
          <p className="mt-2 text-[13px] leading-[1.6] text-[var(--moon-dim)]">{summary.detail}</p>

          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['本局轮数', summary.turns],
              ['命中信号', summary.signals],
              ['总局数', summary.totalGames],
              ['胜率', `${summary.winRate}%`],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-[var(--radius)] border border-[var(--night-line)] p-3">
                <dt className="rf-ellipsis text-[11px] font-medium text-[var(--moon-faint)]">{label}</dt>
                <dd className="rf-num mt-1 text-[15px] font-bold text-[var(--moon)]">{value}</dd>
              </div>
            ))}
          </dl>
          <Link
            href="/reverse"
            className="mt-6 inline-flex h-11 items-center rounded-[var(--radius)] bg-[var(--ux-accent)] px-5 text-[13px] font-semibold text-[var(--ux-accent-ink)]"
          >
            再练一局 →
          </Link>
        </div>
      )}
    </section>
  );
}
