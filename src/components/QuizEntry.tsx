'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getLatestResult, shouldPromptRetention } from '@/lib/quiz/storage';
import type { SjtResult } from '@/lib/types';

// 首页测验入口：前测引导 + 7 天留存提醒（数据仅存本地）
export function QuizEntry() {
  const [pre, setPre] = useState<SjtResult | null>(null);
  const [retentionDue, setRetentionDue] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setPre(getLatestResult('pre'));
    setRetentionDue(shouldPromptRetention());
    setMounted(true);
  }, []);

  //  hydration 安全：未挂载前不渲染，避免 SSR/CSR 不一致
  if (!mounted) return null;

  const prePercent = pre ? Math.round((pre.score / pre.total) * 100) : null;

  return (
    <section className="py-6">
      {retentionDue && (
        <Link
          href="/quiz?phase=retention"
          className="block mb-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-800 hover:bg-amber-100"
        >
          距你上次测验已过 7 天——花 2 分钟做个留存测验，看看防守本能还在不在 →
        </Link>
      )}
      <div className="rounded-2xl border border-border bg-card p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="font-semibold mb-1">反诈能力测验（SJT）</div>
          <div className="text-sm text-neutral-600">
            {pre
              ? `你已完成前测（${prePercent} 分）。做完演练再来后测，能力提升一眼可见。`
              : '8 道情境题测出你的基线水平，训练后复测对比，用数据证明训练效果。'}
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          {pre ? (
            <Link
              href="/quiz?phase=post"
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-dark"
            >
              去做后测
            </Link>
          ) : (
            <Link
              href="/quiz?phase=pre"
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-dark"
            >
              2 分钟前测
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
