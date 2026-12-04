'use client';

import { useState } from 'react';
import { ChevronDown, User, AlertTriangle } from 'lucide-react';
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
      <h3 className="text-xl font-semibold tracking-tight">逐轮拆解</h3>

      {snapshot.turns.length === 0 && (
        <div className="text-sm text-muted-foreground py-8 text-center rounded-card border border-dashed border-border">
          无对话记录。
        </div>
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
    <div
      className={`rounded-card border p-5 transition ${
        hasDetections ? 'border-warning/30 bg-warning-soft/40' : 'border-border bg-card'
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="text-xs text-muted-foreground">
          第 {turn.turnIndex + 1} 轮 · 节点 {turn.nodeIndex + 1}
        </div>
        <div className="flex gap-1.5 flex-wrap justify-end">
          {turn.detections.map((d, idx) => (
            <SignalBadge key={`${d.signal}-${d.turnIndex}-${idx}`} signal={d.signal} />
          ))}
        </div>
      </div>

      {/* 成对呈现：诈骗者陷阱 + 用户回应 */}
      <div className="space-y-2.5">
        <Quote side="scammer" text={turn.scammerReply} />
        <Quote side="user" text={turn.userText} />
      </div>

      {/* 展开详情 */}
      {hasDetections && (
        <button
          onClick={() => setExpanded(e => !e)}
          className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          {expanded ? '收起' : `展开 ${turn.detections.length} 个信号详情`}
          <ChevronDown className={`h-3 w-3 transition ${expanded ? 'rotate-180' : ''}`} />
        </button>
      )}

      {expanded && (
        <div className="mt-4 pt-4 border-t border-border space-y-3">
          {turn.detections.map((d, idx) => {
            const sig = SIGNAL_MAP[d.signal];
            return (
              <div key={`${d.signal}-${d.turnIndex}-${idx}`} className="text-sm">
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <SignalBadge signal={d.signal} />
                  <span className="text-xs text-muted-foreground">
                    证据：“{d.evidence}”
                  </span>
                </div>
                <div className="text-foreground/75 leading-relaxed">
                  <span className="font-medium text-foreground">为什么危险：</span>
                  {sig.plainMeaning}
                </div>
                <div className="text-safe mt-0.5 leading-relaxed">
                  <span className="font-medium">正确做法：</span>
                  {sig.correctAction}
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
      <div
        className={`shrink-0 mt-0.5 flex h-6 w-6 items-center justify-center rounded-tag ${
          isScammer ? 'bg-danger-soft text-danger' : 'bg-primary-soft text-primary'
        }`}
      >
        {isScammer ? <AlertTriangle className="h-3 w-3" /> : <User className="h-3 w-3" />}
      </div>
      <div
        className={`flex-1 rounded-control px-3.5 py-2.5 leading-relaxed ${
          isScammer
            ? 'bg-danger-soft/50 border border-danger/15 text-foreground/90'
            : 'bg-primary-soft/50 border border-primary/15 text-foreground/90'
        }`}
      >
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
      className={`inline-flex items-center rounded-tag px-2 py-0.5 text-[11px] font-medium ${
        isAsset
          ? 'bg-danger-soft text-danger border border-danger/25'
          : 'bg-warning-soft text-warning border border-warning/25'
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
    <div className="rounded-card border border-border bg-card p-5 mt-6 shadow-soft">
      <h4 className="text-sm font-semibold mb-3 tracking-tight">信号汇总</h4>
      <div className="space-y-2">
        {entries.map(([sigId, info]) => {
          const sig: RiskSignal | undefined = SIGNAL_MAP[sigId as SignalId];
          if (!sig) return null;
          return (
            <div key={sigId} className="flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2">
                <SignalBadge signal={sigId as SignalId} />
                <span className="text-muted-foreground text-xs">× {info.count}</span>
              </div>
              <div
                className="text-xs text-neutral-400 max-w-[60%] truncate"
                title={info.evidence.join('; ')}
              >
                {info.evidence.slice(0, 2).join(' / ')}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
