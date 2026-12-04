'use client';

import { useState } from 'react';
import type { DrillMetrics, DrillSnapshot, RiskSignal, SignalId } from '@/lib/types';
import { SIGNAL_MAP } from '@/data/signals';

interface SignalTimelineProps {
  snapshot: DrillSnapshot;
  metrics: DrillMetrics;
}

// 报告页时间线：成对呈现诈骗者原话（陷阱）+ 用户回应（上钩）+ 信号 + 为什么危险。
// 设计文档硬要求：每条"坑"必须同时包含这四个要素。

export function SignalTimeline({ snapshot, metrics }: SignalTimelineProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">逐轮拆解</h3>

      {snapshot.turns.length === 0 && (
        <div className="text-sm text-neutral-500 py-8 text-center">无对话记录。</div>
      )}

      {snapshot.turns.map((turn) => (
        <TurnRow key={turn.turnIndex} turn={turn} />
      ))}

      <SignalBreakdownPanel metrics={metrics} />
    </div>
  );
}

function TurnRow({ turn }: { turn: DrillSnapshot['turns'][number] }) {
  const [expanded, setExpanded] = useState(false);
  const hasDetections = turn.detections.length > 0;

  return (
    <div className={`rounded-xl border p-4 ${hasDetections ? 'border-warning/30 bg-warning/[0.03]' : 'border-border bg-card'}`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="text-xs text-neutral-500">第 {turn.turnIndex + 1} 轮 · 节点 {turn.nodeIndex + 1}</div>
        <div className="flex gap-1 flex-wrap">
          {turn.detections.map((d, idx) => (
            <SignalBadge key={`${d.signal}-${d.turnIndex}-${idx}`} signal={d.signal} />
          ))}
        </div>
      </div>

      {/* 成对呈现：诈骗者陷阱 + 用户回应 */}
      <div className="space-y-3">
        <Quote side="scammer" text={turn.scammerReply} />
        <Quote side="user" text={turn.userText} />
      </div>

      {/* 展开详情 */}
      {hasDetections && (
        <button
          onClick={() => setExpanded(e => !e)}
          className="mt-3 text-xs text-primary hover:underline"
        >
          {expanded ? '收起' : `展开 ${turn.detections.length} 个信号详情`}
        </button>
      )}

      {expanded && (
        <div className="mt-3 pt-3 border-t border-border space-y-2">
          {turn.detections.map((d, idx) => {
            const sig = SIGNAL_MAP[d.signal];
            return (
              <div key={`${d.signal}-${d.turnIndex}-${idx}`} className="text-sm">
                <div className="flex items-center gap-2 mb-1">
                  <SignalBadge signal={d.signal} />
                  <span className="text-neutral-500 text-xs">
                    证据："{d.evidence}"
                  </span>
                </div>
                <div className="text-neutral-600">
                  <strong className="text-neutral-800">为什么危险：</strong>{sig.plainMeaning}
                </div>
                <div className="text-safe">
                  <strong>正确做法：</strong>{sig.correctAction}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Quote({ side, text }: { side: 'scammer' | 'user'; text: string }) {
  const isScammer = side === 'scammer';
  return (
    <div className={`flex items-start gap-3 text-sm ${isScammer ? '' : ''}`}>
      <div className={`shrink-0 w-16 text-right text-xs ${isScammer ? 'text-danger' : 'text-primary'}`}>
        {isScammer ? '诈骗者' : '你'}
      </div>
      <div className={`flex-1 rounded-lg px-3 py-2 ${
        isScammer
          ? 'bg-danger/5 border border-danger/20'
          : 'bg-primary/5 border border-primary/20'
      }`}>
        {text}
      </div>
    </div>
  );
}

function SignalBadge({ signal }: { signal: SignalId }) {
  const sig = SIGNAL_MAP[signal];
  const isAsset = sig.layer === 'asset';
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${
        isAsset
          ? 'bg-danger/10 text-danger border border-danger/30'
          : 'bg-warning/10 text-warning border border-warning/30'
      }`}
      title={sig.plainMeaning}
    >
      {sig.label}
    </span>
  );
}

function SignalBreakdownPanel({ metrics }: { metrics: DrillMetrics }) {
  const entries = Array.from(metrics.signalBreakdown.entries());
  if (entries.length === 0) return null;

  return (
    <div className="rounded-xl border border-border bg-card p-4 mt-6">
      <h4 className="text-sm font-semibold mb-3">信号汇总</h4>
      <div className="space-y-1">
        {entries.map(([sigId, info]) => {
          const sig: RiskSignal | undefined = SIGNAL_MAP[sigId as SignalId];
          if (!sig) return null;
          return (
            <div key={sigId} className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <SignalBadge signal={sigId as SignalId} />
                <span className="text-neutral-500">× {info.count}</span>
              </div>
              <div className="text-xs text-neutral-400 max-w-xs truncate" title={info.evidence.join('; ')}>
                {info.evidence.slice(0, 2).join(' / ')}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
