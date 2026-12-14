'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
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
  if (!scenario) return <div className="p-8 text-center text-neutral-500">场景不存在。</div>;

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
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="text-muted-foreground mb-4">没有可用的演练记录。</div>
        <Link
          href="/train"
          className="inline-flex items-center gap-2 rounded-control bg-primary px-6 py-2.5 text-primary-foreground font-medium shadow-primary transition hover:bg-primary-dark"
        >
          开始一次随机演练
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs text-muted-foreground">训练报告 · 场景揭晓</div>
          <h1 className="text-2xl font-semibold tracking-tight mt-1">本次演练结果</h1>
        </div>
        <div className="flex gap-2 text-sm">
          <Link
            href={`/train?scenario=${scenarioId}`}
            className="rounded-control bg-primary px-3.5 py-1.5 font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark"
          >
            重练本场景
          </Link>
          <Link href="/train" className="rounded-control border border-border px-3.5 py-1.5 text-foreground/80 transition hover:bg-muted">
            随机盲抽
          </Link>
          <Link href="/scenarios" className="rounded-control border border-border px-3.5 py-1.5 text-foreground/80 transition hover:bg-muted">
            了解盲抽机制
          </Link>
        </div>
      </div>

      {scoreDelta !== null && (
        <div className={`rounded-card border px-4 py-3 text-sm flex items-center justify-between ${
          scoreDelta >= 0 ? 'border-safe/30 bg-safe-soft text-safe' : 'border-warning/30 bg-warning-soft text-warning'
        }`}>
          <span>与上次同场景演练（{prevScore} 分）相比</span>
          <span className="font-semibold tabular-nums">
            {scoreDelta >= 0 ? `进步 ${scoreDelta} 分 ↑` : `退步 ${Math.abs(scoreDelta)} 分 ↓`}
          </span>
        </div>
      )}
      {scoreDelta === null && (
        <div className="rounded-card border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
          这是你在「{scenario.title}」的首次演练——再练一次就能看到分数变化。
        </div>
      )}

      <Link
        href="/quiz?phase=post"
        className="block rounded-card border border-primary/25 bg-primary-soft px-4 py-3 text-sm font-medium text-primary transition hover:bg-primary/10"
      >
        做完演练，花 3 分钟做个后测 → 量化你这次训练的能力提升
      </Link>

      <ReportCard metrics={metrics} />
      <div className="flex justify-center">
        <ImageExporter snapshot={snapshot} metrics={metrics} />
      </div>
      <SignalTimeline snapshot={snapshot} metrics={metrics} />
      <ScoreBreakdown metrics={metrics} />
      {hasPsychologyData(snapshot) && snapshot.psychology && (
        <PsychologyTimeline data={snapshot.psychology} />
      )}
      <StageDebrief snapshot={snapshot} />
      <EvidencePanel scenario={scenario} />
    </div>
  );
}
