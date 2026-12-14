'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Bell } from 'lucide-react';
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
          className="group mb-3 flex items-center gap-2 rounded-card border border-warning/30 bg-warning-soft/60 px-5 py-3 text-sm text-foreground/85 transition hover:bg-warning-soft"
        >
          <Bell className="h-4 w-4 shrink-0 text-warning" />
          距你上次测验已过 7 天——花 2 分钟做个留存测验，看看防守本能还在不在
          <ArrowRight className="h-4 w-4 shrink-0 text-warning transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}

      {/* 测验条。左侧一条朱砂竖线标记"这是一个独立环节"，
          与首页首屏的注记用同一种语言，全站形成呼应。 */}
      <div className="flex flex-col gap-6 rounded-card border border-border bg-card p-6 md:flex-row md:items-center md:justify-between md:gap-8 md:p-7">
        <div className="flex gap-4 border-l-2 border-accent/50 pl-4 md:pl-5">
          <div>
            <div className="type-eyebrow">能力基线</div>
            <div className="mt-1.5 font-serif text-lg font-semibold tracking-tight">
              反诈能力测验（SJT）
            </div>
            <div className="mt-2 max-w-md text-[13.5px] leading-[1.75] text-muted-foreground">
              {pre
                ? `你已完成前测（${prePercent} 分）。做完演练再来后测，能力提升一眼可见。`
                : '8 道情境题测出你的基线水平。训练后复测对比，才知道到底是哪一步变强了。'}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-4">
          {/* 题目数与耗时做成档案标签的样子，让右侧不空 */}
          <div className="hidden font-mono text-[11px] leading-relaxed tracking-wide text-neutral-500 sm:block">
            8 题 / 约 2 分钟
            <br />
            结果仅存本地
          </div>
          <Link
            href={pre ? '/quiz?phase=post' : '/quiz?phase=pre'}
            className="group inline-flex h-11 items-center gap-2 rounded-control bg-primary px-5 text-sm font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark active:translate-y-px"
          >
            {pre ? '去做后测' : '2 分钟前测'}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
