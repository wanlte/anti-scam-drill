'use client';

import { useState } from 'react';
import { ChevronDown, AlertTriangle, User, CornerDownRight } from 'lucide-react';
import type { DrillMetrics, DrillSnapshot, RiskSignal, SignalId } from '@/lib/types';
import { SIGNAL_MAP } from '@/data/signals';

interface SignalTimelineProps {
  snapshot: DrillSnapshot;
  metrics: DrillMetrics;
}

// 报告页逐轮拆解：一条竖线串起整场对话，每个轮次是线上的一个节点。
// 设计文档硬要求：每条"坑"必须同时包含诈骗者原话、用户回应、命中的信号、为什么危险。
//
// 呈现上用一条 border-l 的脊线而不是每轮一张卡——卡会让 6 轮对话变成 6 个并列的方块，
// 而对话是有先后顺序的，竖线才读得出"一步步被推着走"。

export function SignalTimeline({ snapshot, metrics }: SignalTimelineProps) {
  return (
    <section className="paper-card px-5 py-6 md:px-9 md:py-8">
      <div className="type-eyebrow">逐轮拆解</div>
      <h2 className="type-title mt-2">每一句话把对话推向了哪里</h2>
      <p className="mt-2.5 max-w-2xl text-[13.5px] leading-[1.85] text-muted-foreground">
        左边是对方说的，右边是你说的。灰色是对方的话术，朱砂是你踩中的信号位置。
      </p>

      {snapshot.turns.length === 0 && (
        <div className="mt-6 border-y border-dashed border-border px-4 py-10 text-center text-[13px] text-muted-foreground">
          这一局没有产生对话记录——演练可能被中途关掉了。
        </div>
      )}

      {snapshot.turns.length > 0 && (
        <ol className="mt-7 border-l border-border">
          {snapshot.turns.map(turn => (
            <TurnNode key={turn.turnIndex} turn={turn} />
          ))}
        </ol>
      )}

      <SignalBreakdownPanel metrics={metrics} />
    </section>
  );
}

function TurnNode({ turn }: { turn: DrillSnapshot['turns'][number] }) {
  const [expanded, setExpanded] = useState(false);
  const hasDetections = turn.detections.length > 0;

  return (
    <li className="relative pb-8 pl-5 last:pb-0 md:pl-7">
      {/* 脊线上的节点。命中信号时是朱砂实心，未命中时是纸色空心——一个点就能看出这轮有没有问题 */}
      <span
        aria-hidden
        className={`absolute -left-[4.5px] top-1.5 h-2 w-2 rounded-full border ${
          hasDetections ? 'border-accent bg-accent' : 'border-neutral-300 bg-background'
        }`}
      />

      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-mono text-[11px] tabular text-neutral-500">
          第 {String(turn.turnIndex + 1).padStart(2, '0')} 轮
        </span>
        <span className="font-mono text-[10px] text-neutral-300">
          节点 {turn.nodeIndex + 1}
        </span>
        {turn.intent === 'hangup' && (
          <span className="font-mono text-[10px] tracking-wide text-safe">你挂断了</span>
        )}
        {turn.intent === 'help' && (
          <span className="font-mono text-[10px] tracking-wide text-muted-foreground">
            求助轮 · 不计入判定
          </span>
        )}
      </div>

      {/* 成对呈现：对方的话在上，你的回在下。两句都用 paper-sunk 压进纸里，
          靠左侧 2px 竖条区分说话人，不用气泡——这是案卷里的问答记录，不是聊天界面。 */}
      <div className="mt-3 space-y-2">
        <Quote side="scammer" text={turn.scammerReply} />
        <Quote side="user" text={turn.userText} />
      </div>

      {hasDetections && (
        <div className="mt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {turn.detections.map((d, idx) => (
              <SignalBadge key={`${d.signal}-${d.turnIndex}-${idx}`} signal={d.signal} />
            ))}
            <button
              onClick={() => setExpanded(e => !e)}
              aria-expanded={expanded}
              className="ml-1 inline-flex h-7 items-center gap-1 rounded-control px-1.5 text-[11px] text-muted-foreground transition hover:text-accent"
            >
              {expanded ? '收起' : '看为什么'}
              <ChevronDown
                className={`h-3 w-3 transition-transform ${expanded ? 'rotate-180' : ''}`}
              />
            </button>
          </div>

          {expanded && (
            <div className="mt-3 space-y-3 border-l border-border pl-3.5">
              {turn.detections.map((d, idx) => {
                const sig = SIGNAL_MAP[d.signal];
                return (
                  <div key={`${d.signal}-${d.turnIndex}-${idx}`}>
                    <div className="flex flex-wrap items-center gap-2">
                      <SignalBadge signal={d.signal} />
                      <span className="text-[11px] leading-relaxed text-muted-foreground">
                        证据「{d.evidence}」
                      </span>
                    </div>
                    <p className="mt-1.5 text-[12.5px] leading-[1.8] text-foreground/80">
                      <span className="font-semibold text-foreground">为什么危险　</span>
                      {sig.plainMeaning}
                    </p>
                    <p className="mt-1 flex gap-1.5 text-[12.5px] leading-[1.8] text-safe">
                      <CornerDownRight className="mt-1 h-3 w-3 shrink-0" aria-hidden />
                      <span>
                        <span className="font-semibold">正确做法　</span>
                        {sig.correctAction}
                      </span>
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function Quote({ side, text }: { side: 'scammer' | 'user'; text: string }) {
  const isScammer = side === 'scammer';
  return (
    <div className={`paper-sunk border-l-2 px-3 py-2.5 ${isScammer ? 'border-l-danger/70' : 'border-l-primary/40'}`}>
      <div className="mb-1 flex items-center gap-1.5 font-mono text-[9.5px] tracking-[0.12em] text-neutral-500">
        {isScammer ? (
          <AlertTriangle className="h-2.5 w-2.5 text-danger" aria-hidden />
        ) : (
          <User className="h-2.5 w-2.5" aria-hidden />
        )}
        {isScammer ? '对方' : '你'}
      </div>
      <p className="text-[13px] leading-[1.85] text-foreground/85">{text || '（没有回复）'}</p>
    </div>
  );
}

/** 信号标签。资产层用 danger，情绪层用 warning——层级差异靠颜色，不靠形状。 */
function SignalBadge({ signal }: { signal: SignalId }) {
  const sig = SIGNAL_MAP[signal];
  const isAsset = sig.layer === 'asset';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-tag border px-1.5 py-0.5 text-[10.5px] font-semibold tracking-[0.04em] ${
        isAsset ? 'border-danger/50 text-danger' : 'border-warning/50 text-warning'
      }`}
      title={sig.plainMeaning}
    >
      <span
        aria-hidden
        className={`h-1 w-1 rounded-full ${isAsset ? 'bg-danger' : 'bg-warning'}`}
      />
      {sig.label}
    </span>
  );
}

function SignalBreakdownPanel({ metrics }: { metrics: DrillMetrics }) {
  const entries = Array.from(metrics.signalBreakdown.entries());
  if (entries.length === 0) return null;

  return (
    <div className="mt-8 border-t border-border pt-5">
      <div className="flex items-baseline justify-between gap-3">
        <div className="type-eyebrow">信号汇总</div>
        <div className="font-mono text-[10px] tracking-wide text-neutral-500">
          {entries.length} 类命中
        </div>
      </div>
      <ul className="mt-3 divide-y divide-border border-y border-border">
        {entries.map(([sigId, info]) => {
          const sig: RiskSignal | undefined = SIGNAL_MAP[sigId as SignalId];
          if (!sig) return null;
          return (
            <li
              key={sigId}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5"
            >
              <div className="flex items-center gap-2">
                <SignalBadge signal={sigId as SignalId} />
                <span className="tabular font-mono text-[10.5px] text-neutral-500">
                  × {info.count}
                </span>
              </div>
              <div
                className="max-w-[62%] truncate text-[11px] text-muted-foreground"
                title={info.evidence.join('；')}
              >
                {info.evidence.slice(0, 2).join(' / ')}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
