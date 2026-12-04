'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useDrillStore } from '@/store/drillStore';
import { loadHistory } from '@/lib/storage';
import { ReportCard } from '@/components/ReportCard';
import { SignalTimeline } from '@/components/SignalTimeline';
import { ImageExporter } from '@/components/ImageExporter';
import { EvidencePanel } from '@/components/EvidencePanel';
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

  if (!snapshot || !metrics) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="text-neutral-500 mb-4">没有可用的演练记录。</div>
        <Link
          href="/train"
          className="inline-block rounded-full bg-primary px-6 py-2 text-primary-foreground font-medium"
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
          <div className="text-xs text-neutral-500">训练报告 · 场景揭晓</div>
          <h1 className="text-2xl font-bold mt-1">本次演练结果</h1>
        </div>
        <div className="flex gap-2 text-sm">
          <Link href="/train" className="rounded-lg border border-border px-3 py-1.5 hover:bg-neutral-100">
            再来一次
          </Link>
          <Link href="/scenarios" className="rounded-lg bg-primary px-3 py-1.5 text-primary-foreground hover:bg-primary-dark">
            了解随机盲抽
          </Link>
        </div>
      </div>

      <ReportCard metrics={metrics} />
      <div className="flex justify-center">
        <ImageExporter snapshot={snapshot} metrics={metrics} />
      </div>
      <SignalTimeline snapshot={snapshot} metrics={metrics} />
      <EvidencePanel scenario={scenario} />
    </div>
  );
}
