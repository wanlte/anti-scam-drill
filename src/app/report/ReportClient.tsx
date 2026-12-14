'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { useDrillStore } from '@/store/drillStore';
import { loadHistory } from '@/lib/storage';
import { buildReport } from '@/lib/score/metrics';
import { ReportCard } from '@/components/ReportCard';
import { ScoreBreakdown } from '@/components/ScoreBreakdown';
import { SignalTimeline } from '@/components/SignalTimeline';
import { ImageExporter } from '@/components/ImageExporter';
import { EvidencePanel } from '@/components/EvidencePanel';
import { StageDebrief } from '@/components/StageDebrief';
import { PsychologyTimeline, hasPsychologyData } from '@/components/PsychologyTimeline';
import { getScenario } from '@/data/scenarios';

// 报告页 = 一份复盘卷宗。
//
// 阅读顺序是刻意固定的：先看判词（守没守住、钱还在不在），再看分数怎么来的，
// 再看当时情绪被推到了哪一步，最后逐轮翻证据、读下一步该做什么。
// 分数表绝不能压在结论上面——用户点进来第一眼要看到的是"我这次怎么样"，不是一张仪表盘。

export function ReportClient({ scenarioId }: { scenarioId: string }) {
  const store = useDrillStore();
  const [mode, setMode] = useState<'current' | 'history'>('current');
  const [historySnapshot, setHistorySnapshot] = useState<ReturnType<typeof loadHistory>[number] | null>(null);

  useEffect(() => {
    if (store.snapshot && store.metrics && store.scenarioId === scenarioId) {
      setMode('current');
      return;
    }
    const history = loadHistory();
    const match = history.find(h => h.scenarioId === scenarioId);
    if (match) {
      setHistorySnapshot(match);
      setMode('history');
    }
  }, [store.snapshot, store.metrics, store.scenarioId, scenarioId]);

  const scenario = getScenario(scenarioId);
  if (!scenario) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20">
        <div className="type-eyebrow">错误</div>
        <h1 className="type-title mt-2">找不到这一份卷宗</h1>
        <p className="mt-3 max-w-lg text-sm leading-[1.85] text-muted-foreground">
          链接里的场景编号「
          <span className="font-mono text-[12px] text-foreground/70">{scenarioId}</span>
          」不在题库里。可能是链接被截断了，或者这一版题库已经更新。
        </p>
        <Link
          href="/scenarios"
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-control bg-primary px-5 text-sm font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark"
        >
          看全部场景
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    );
  }

  const snapshot = mode === 'current' ? store.snapshot : historySnapshot;
  const metrics = mode === 'current' ? store.metrics : null;

  // 同场景上一次演练分数（刻意练习闭环：让进步/退步可见）
  const previousSameScenario = snapshot
    ? loadHistory()
        .filter(h => h.scenarioId === scenarioId && h.settledAt < snapshot.settledAt)
        .sort((a, b) => b.settledAt - a.settledAt)[0]
    : null;
  const prevScore = previousSameScenario ? buildReport(previousSameScenario).score : null;
  const scoreDelta = prevScore !== null && metrics ? metrics.score - prevScore : null;

  if (!snapshot || !metrics) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 md:py-20">
        <div className="type-eyebrow">空卷宗</div>
        <h1 className="type-title mt-2">这一份还没有内容</h1>
        <p className="mt-3 max-w-lg text-sm leading-[1.85] text-muted-foreground">
          报告只在你完整走完一局演练后生成。上面的成绩来自这一次会话——刷新页面或换设备后，
          本地就没有记录可读了。
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            href="/train"
            className="inline-flex h-11 w-fit items-center gap-2 rounded-control bg-primary px-5 text-sm font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark"
          >
            开始一次随机演练
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <Link href="/cases" className="text-[13px] text-muted-foreground transition hover:text-accent">
            先读几条真实案卷 →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      {/* ===== 页头：这是哪一份卷宗 ===== */}
      <header className="border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="type-eyebrow">复盘卷宗</span>
          <span className="font-mono text-[10px] tracking-wide text-neutral-300">
            {mode === 'history' ? '来自本地历史记录' : '本次会话'}
          </span>
        </div>

        <div className="mt-3 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="type-display max-w-[22ch]">这一局，你是怎么走完的</h1>
            <p className="mt-3 max-w-xl text-[13.5px] leading-[1.85] text-muted-foreground">
              场景是随机抽的，你事先不知道是哪一种。下面是对方用过的每一步、你接住的每一次、
              以及钱最后去了哪里。
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href={`/train?scenario=${scenarioId}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-control border border-border px-3.5 text-[13px] text-foreground/80 transition hover:border-neutral-300 hover:bg-muted"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              重练本场景
            </Link>
            <Link
              href="/train"
              className="inline-flex h-10 items-center rounded-control bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition hover:bg-primary-dark"
            >
              随机再来一局
            </Link>
          </div>
        </div>

        {/* 场景元信息：揭晓后才可以写在这里，演练中它是隐藏的 */}
        <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono text-[10.5px] tracking-wide text-neutral-500">
          <span className="text-foreground/70">{scenario.title}</span>
          <span>{scenario.evidence.fraudType}</span>
          <span>{snapshot.turns.length} 轮对话</span>
          <span>{new Date(snapshot.settledAt).toLocaleDateString('zh-CN')}</span>
        </div>
      </header>

      <div className="mt-7 space-y-6">
        {/* ===== 判词 ===== */}
        <ReportCard metrics={metrics} />

        {/* ===== 与上次对比：只在有数据时出现，写成一行档案注记，不做成彩色横幅 ===== */}
        {scoreDelta !== null ? (
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-y border-border px-1 py-3">
            <span className="text-[12.5px] text-muted-foreground">
              同场景上一局 <span className="tabular text-foreground/80">{prevScore}</span> 分
            </span>
            <span
              className={`tabular text-[13px] font-semibold ${
                scoreDelta >= 0 ? 'text-safe' : 'text-warning'
              }`}
            >
              {scoreDelta >= 0
                ? `进步 ${scoreDelta} 分 ↑`
                : `退步 ${Math.abs(scoreDelta)} 分 ↓`}
            </span>
          </div>
        ) : (
          <div className="border-y border-border px-1 py-3 text-[12.5px] text-muted-foreground">
            这是你在「{scenario.title}」的首次演练——再抽到同一场景，这里会显示分数变化。
          </div>
        )}

        {/* ===== 分数怎么来的 ===== */}
        <ScoreBreakdown metrics={metrics} />

        {/* ===== 当时情绪被推到哪一步 ===== */}
        {hasPsychologyData(snapshot) && snapshot.psychology && (
          <PsychologyTimeline data={snapshot.psychology} />
        )}

        {/* ===== 逐轮证据 ===== */}
        <SignalTimeline snapshot={snapshot} metrics={metrics} />

        {/* ===== 下次怎么办 ===== */}
        <StageDebrief snapshot={snapshot} />

        {/* ===== 这个场景对应哪种真实诈骗 ===== */}
        <EvidencePanel scenario={scenario} />

        {/* ===== 收尾：两个出口 ===== */}
        <div className="border-t border-border pt-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <Link
              href="/quiz?phase=post"
              className="group flex flex-1 items-start gap-4 rounded-card border border-border bg-card px-4 py-4 transition hover:border-neutral-300 md:px-5"
            >
              <span aria-hidden className="mt-0.5 block h-8 w-[2px] shrink-0 bg-accent" />
              <span className="min-w-0">
                <span className="type-eyebrow block text-accent">下一步 · 约 3 分钟</span>
                <span className="mt-1 block text-[13.5px] leading-[1.7] text-foreground">
                  做一次后测，量化这次演练到底改变了什么
                </span>
                <span className="mt-0.5 block text-[11.5px] leading-relaxed text-muted-foreground">
                  同一套情境题再答一遍，才有前后可比的两个分数。
                </span>
              </span>
              <ArrowRight
                className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-accent"
                aria-hidden
              />
            </Link>

            <div className="shrink-0 md:pl-4">
              <ImageExporter snapshot={snapshot} metrics={metrics} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
