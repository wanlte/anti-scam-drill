'use client';

import { useMemo, useState } from 'react';
import { Activity, ArrowRight, ChevronDown, RotateCcw, ShieldCheck, TrendingUp } from 'lucide-react';
import type { PsychologySnapshot } from '@/lib/types';
import type { CaseStageId } from '@/data/cases/types';
import type { EmotionVector, StageTransitionReason } from '@/lib/psychology/types';
import { computeSusceptibility, computeDefenseStrength } from '@/lib/psychology/utils';
import { getStageGoal } from '@/lib/psychology/stageGoals';

// 报告页心理时间线：把训练时"感觉被推着走"变成可回看的曲线。
// 只呈现事实 + 阶段结构，不额外评价，避免报告变成说教。

const STAGE_ORDER: CaseStageId[] = ['contact', 'trust', 'pressure', 'request', 'review'];

const REASON_LABEL: Record<StageTransitionReason, string> = {
  emotion: '情绪到位',
  turn: '强行推进',
  rollback: '警觉回退',
};

const DIMENSIONS: { key: keyof EmotionVector; label: string; cls: string }[] = [
  { key: 'trust', label: '信任', cls: 'bg-primary' },
  { key: 'fear', label: '恐惧', cls: 'bg-warning' },
  { key: 'hesitation', label: '犹豫', cls: 'bg-warning-light' },
  { key: 'vigilance', label: '警觉', cls: 'bg-safe' },
  { key: 'sunk_cost', label: '沉没成本', cls: 'bg-danger' },
];

interface PsychologyTimelineProps {
  data: PsychologySnapshot;
}

export function PsychologyTimeline({ data }: PsychologyTimelineProps) {
  const { history, finalEmotionVector, committedAmount } = data;

  // 每轮派生指标现算：不把公式结果存进 localStorage，避免版本漂移
  const points = useMemo(
    () =>
      history.map(h => ({
        turn: h.turn,
        stage: h.stage,
        ev: h.emotionVector,
        susceptibility: computeSusceptibility(h.emotionVector),
        defense: computeDefenseStrength(h.emotionVector),
        userText: h.userText,
        scammerReply: h.scammerReply,
        reason: h.transitionReason,
      })),
    [history],
  );

  if (points.length === 0) return null;

  const transitions = points.filter(p => p.reason);
  const rollbacks = transitions.filter(p => p.reason === 'rollback').length;
  const forced = transitions.filter(p => p.reason === 'turn').length;
  const peakSusceptibility = Math.max(...points.map(p => p.susceptibility));
  const peakTurn = points.find(p => p.susceptibility === peakSusceptibility)?.turn ?? 1;

  return (
    <section className="rounded-card border border-border bg-card p-5 space-y-5 shadow-soft">
      <div>
        <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5">
          <Activity className="h-3.5 w-3.5" />
          心理轨迹复盘 · 你的情绪被推到了哪一步
        </div>
        <h2 className="text-lg font-semibold tracking-tight">易受骗程度随对话推进的变化</h2>
        <p className="mt-2 text-sm leading-6 text-foreground/75">
          曲线的每一次上翘，都对应对方一次成功的话术落点；每一次下压，对应你的一次核实或拒绝。
          峰值出现在第 {peakTurn} 轮（{Math.round(peakSusceptibility * 100)}%），那就是你最容易松口的时刻。
        </p>
      </div>

      {/* 关键数字 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatBlock
          label="峰值易受骗度"
          value={`${Math.round(peakSusceptibility * 100)}%`}
          hint={`第 ${peakTurn} 轮`}
          tone={peakSusceptibility >= 0.6 ? 'danger' : peakSusceptibility >= 0.4 ? 'warning' : 'safe'}
        />
        <StatBlock
          label="最终防御强度"
          value={`${Math.round(computeDefenseStrength(finalEmotionVector) * 100)}%`}
          hint="越高越好"
          tone={computeDefenseStrength(finalEmotionVector) >= 0.6 ? 'safe' : 'warning'}
        />
        <StatBlock
          label="阶段回退"
          value={rollbacks > 0 ? `${rollbacks} 次` : '无'}
          hint={rollbacks > 0 ? '你顶回去了' : '全程未迫使对方退让'}
          tone={rollbacks > 0 ? 'safe' : 'muted'}
        />
        <StatBlock
          label="自述已转出"
          value={committedAmount > 0 ? `¥${committedAmount.toLocaleString('zh-CN')}` : '¥0'}
          hint={committedAmount > 0 ? '训练中你亲口承认的金额' : '始终未松口'}
          tone={committedAmount > 0 ? 'danger' : 'safe'}
        />
      </div>

      {/* 阶段推进条 */}
      <div>
        <h3 className="text-sm font-semibold mb-2">话术链推进路线</h3>
        <div className="flex items-center gap-1.5 flex-wrap">
          {STAGE_ORDER.map((id, i) => {
            const turnsHere = points.filter(p => p.stage === id);
            const reached = turnsHere.length > 0;
            return (
              <div key={id} className="flex items-center gap-1.5">
                <div
                  className={`rounded-control border px-2.5 py-1.5 text-[11px] ${
                    reached
                      ? 'border-warning/30 bg-warning-soft text-warning'
                      : 'border-border bg-muted/40 text-muted-foreground'
                  }`}
                >
                  <span className="font-semibold">{i + 1}. {getStageGoal(id).label}</span>
                  <span className="ml-1 opacity-70">
                    {reached ? `${turnsHere.length} 轮` : '未进入'}
                  </span>
                </div>
                {i < STAGE_ORDER.length - 1 && (
                  <ArrowRight className="h-3 w-3 text-neutral-300 shrink-0" />
                )}
              </div>
            );
          })}
        </div>
        {forced > 0 && (
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            其中 {forced} 次是对方失去耐心后强行升级——现实里这类诈骗往往在 2-3 轮内就跳到要钱，
            不会给你太多思考时间。
          </p>
        )}
      </div>

      {/* 曲线 */}
      <SusceptibilityChart points={points} />

      {/* 逐轮明细 */}
      <div>
        <h3 className="text-sm font-semibold mb-2">逐轮情绪记录</h3>
        <div className="space-y-1.5">
          {points.map(p => (
            <TurnRow key={p.turn} point={p} />
          ))}
        </div>
      </div>
    </section>
  );
}

function StatBlock({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone: 'safe' | 'warning' | 'danger' | 'muted';
}) {
  const toneCls =
    tone === 'danger' ? 'text-danger'
    : tone === 'warning' ? 'text-warning'
    : tone === 'safe' ? 'text-safe'
    : 'text-foreground';
  return (
    <div className="rounded-control border border-border bg-muted/30 px-3 py-2.5">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className={`mt-0.5 text-lg font-semibold tabular-nums tracking-tight ${toneCls}`}>{value}</div>
      <div className="mt-0.5 text-[10px] text-muted-foreground leading-4">{hint}</div>
    </div>
  );
}

interface ChartPoint {
  turn: number;
  stage: CaseStageId;
  susceptibility: number;
  defense: number;
}

function SusceptibilityChart({ points }: { points: ChartPoint[] }) {
  const W = 640;
  const H = 140;
  const PAD_X = 8;
  const PAD_Y = 10;
  const innerW = W - PAD_X * 2;
  const innerH = H - PAD_Y * 2;
  const n = points.length;

  const xOf = (i: number) => PAD_X + (n === 1 ? innerW / 2 : (innerW * i) / (n - 1));
  const yOf = (v: number) => PAD_Y + innerH * (1 - v);

  const susPath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(p.susceptibility).toFixed(1)}`).join(' ');
  const defPath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(p.defense).toFixed(1)}`).join(' ');
  const areaPath = `${susPath} L${xOf(n - 1).toFixed(1)},${H - PAD_Y} L${xOf(0).toFixed(1)},${H - PAD_Y} Z`;

  // 0.6 是 computeRiskLevel 的 critical 阈值，画出来让人看到"越线"的位置
  const criticalY = yOf(0.6);

  return (
    <div>
      <div className="flex items-center gap-4 mb-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-danger" />
          <span className="text-muted-foreground">易受骗度</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-safe" />
          <span className="text-muted-foreground">防御强度</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-px w-4 border-t border-dashed border-danger/50" />
          <span className="text-muted-foreground">极危线 60%</span>
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto"
        role="img"
        aria-label="易受骗度与防御强度随轮次变化的曲线"
      >
        <defs>
          <linearGradient id="susFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--danger)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--danger)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* 横向参考线 */}
        {[0, 0.25, 0.5, 0.75, 1].map(v => (
          <line
            key={v}
            x1={PAD_X}
            x2={W - PAD_X}
            y1={yOf(v)}
            y2={yOf(v)}
            stroke="var(--border)"
            strokeWidth="1"
          />
        ))}
        <line
          x1={PAD_X}
          x2={W - PAD_X}
          y1={criticalY}
          y2={criticalY}
          stroke="var(--danger)"
          strokeWidth="1"
          strokeDasharray="4 4"
          opacity="0.5"
        />

        <path d={areaPath} fill="url(#susFill)" />
        <path d={susPath} fill="none" stroke="var(--danger)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d={defPath} fill="none" stroke="var(--safe)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="5 3" />

        {points.map((p, i) => (
          <g key={p.turn}>
            <circle cx={xOf(i)} cy={yOf(p.susceptibility)} r="3" fill="var(--danger)" />
            <text
              x={xOf(i)}
              y={H - 1}
              textAnchor="middle"
              fontSize="9"
              fill="var(--muted-foreground)"
            >
              {p.turn}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function TurnRow({
  point,
}: {
  point: {
    turn: number;
    stage: CaseStageId;
    ev: EmotionVector;
    susceptibility: number;
    defense: number;
    userText: string;
    reason?: StageTransitionReason;
  };
}) {
  const [open, setOpen] = useState(false);
  const susPct = Math.round(point.susceptibility * 100);
  const isRisk = point.susceptibility >= 0.6;

  return (
    <div
      className={`rounded-control border px-3 py-2 ${
        isRisk ? 'border-danger/25 bg-danger-soft/30' : 'border-border bg-card'
      }`}
    >
      <button
        onClick={() => setOpen(o => !o)}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
            第 {point.turn} 轮
          </span>
          <span className="shrink-0 rounded-tag bg-muted px-1.5 py-0.5 text-[10px] text-foreground/70">
            {getStageGoal(point.stage).label}
          </span>
          {point.reason && (
            <span
              className={`shrink-0 inline-flex items-center gap-0.5 rounded-tag px-1.5 py-0.5 text-[10px] ${
                point.reason === 'rollback'
                  ? 'bg-safe-soft text-safe'
                  : 'bg-warning-soft text-warning'
              }`}
            >
              {point.reason === 'rollback' ? (
                <RotateCcw className="h-2.5 w-2.5" />
              ) : (
                <TrendingUp className="h-2.5 w-2.5" />
              )}
              {REASON_LABEL[point.reason]}
            </span>
          )}
          <span className="truncate text-xs text-foreground/70">{point.userText}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className={`text-[11px] font-semibold tabular-nums ${isRisk ? 'text-danger' : 'text-foreground/60'}`}>
            {susPct}%
          </span>
          <ChevronDown className={`h-3 w-3 text-neutral-400 transition ${open ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {open && (
        <div className="mt-2.5 space-y-2 border-t border-border pt-2.5">
          <div className="space-y-1.5">
            {DIMENSIONS.map(({ key, label, cls }) => {
              const v = point.ev[key];
              return (
                <div key={key} className="flex items-center gap-2">
                  <span className="w-14 shrink-0 text-right text-[10px] text-muted-foreground">{label}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div className={`h-full rounded-full ${cls}`} style={{ width: `${Math.round(v * 100)}%` }} />
                  </div>
                  <span className="w-8 shrink-0 text-right text-[10px] tabular-nums text-muted-foreground">
                    {Math.round(v * 100)}%
                  </span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3 w-3 text-safe" />
            本轮防守强度 {Math.round(point.defense * 100)}%
          </div>
        </div>
      )}
    </div>
  );
}

/** 供报告页判断是否需要渲染心理区块 */
export function hasPsychologyData(snapshot: { psychology?: PsychologySnapshot }): boolean {
  return !!snapshot.psychology && snapshot.psychology.history.length > 0;
}
