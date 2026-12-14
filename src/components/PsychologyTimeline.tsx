'use client';

import { useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, RotateCcw, ShieldCheck, TrendingUp } from 'lucide-react';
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
    <section className="paper-card px-5 py-6 md:px-9 md:py-8">
      <div className="type-eyebrow">心理轨迹复盘</div>
      <h2 className="type-title mt-2">你的情绪被推到了哪一步</h2>
      <p className="mt-2.5 max-w-2xl text-[13.5px] leading-[1.85] text-muted-foreground">
        曲线的每一次上翘，都对应对方一次成功的话术落点；每一次下压，对应你的一次核实或拒绝。
        峰值出现在第 <span className="tabular font-semibold text-foreground">{peakTurn}</span> 轮（
        <span className="tabular font-semibold text-foreground">
          {Math.round(peakSusceptibility * 100)}%
        </span>
        ），那就是你最容易松口的时刻。
      </p>

      {/* 四个读数。用分隔线排成一行，不做四张彩色小卡——它们同权重，卡片化只是噪音。 */}
      <dl className="mt-6 grid grid-cols-2 gap-px border-y border-border bg-border sm:grid-cols-4">
        <StatCell
          label="峰值易受骗度"
          value={`${Math.round(peakSusceptibility * 100)}%`}
          hint={`第 ${peakTurn} 轮`}
          tone={peakSusceptibility >= 0.6 ? 'danger' : peakSusceptibility >= 0.4 ? 'warning' : 'safe'}
        />
        <StatCell
          label="最终防御强度"
          value={`${Math.round(computeDefenseStrength(finalEmotionVector) * 100)}%`}
          hint="越高越好"
          tone={computeDefenseStrength(finalEmotionVector) >= 0.6 ? 'safe' : 'warning'}
        />
        <StatCell
          label="阶段回退"
          value={rollbacks > 0 ? `${rollbacks} 次` : '无'}
          hint={rollbacks > 0 ? '你顶回去了' : '全程未迫使对方退让'}
          tone={rollbacks > 0 ? 'safe' : 'muted'}
        />
        <StatCell
          label="自述已转出"
          value={committedAmount > 0 ? `¥${committedAmount.toLocaleString('zh-CN')}` : '¥0'}
          hint={committedAmount > 0 ? '训练中你亲口承认的金额' : '始终未松口'}
          tone={committedAmount > 0 ? 'danger' : 'safe'}
        />
      </dl>

      {/* 阶段推进条：五格等宽，走过的格里标轮次数 */}
      <div className="mt-7">
        <div className="type-eyebrow">话术链推进路线</div>
        <div className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-2">
          {STAGE_ORDER.map((id, i) => {
            const turnsHere = points.filter(p => p.stage === id);
            const reached = turnsHere.length > 0;
            return (
              <div key={id} className="flex items-center gap-1.5">
                <div
                  className={`rounded-control border px-2 py-1.5 text-[11px] ${
                    reached
                      ? 'border-warning/40 bg-warning-soft text-warning'
                      : 'border-border text-muted-foreground'
                  }`}
                >
                  <span className="font-semibold">
                    <span className="tabular font-mono">{i + 1}</span>. {getStageGoal(id).label}
                  </span>
                  <span className="ml-1.5 font-mono text-[10px] opacity-75">
                    {reached ? `${turnsHere.length} 轮` : '未进入'}
                  </span>
                </div>
                {i < STAGE_ORDER.length - 1 && (
                  <ArrowRight className="h-3 w-3 shrink-0 text-neutral-300" aria-hidden />
                )}
              </div>
            );
          })}
        </div>
        {forced > 0 && (
          <p className="mt-2.5 max-w-2xl text-[12px] leading-[1.75] text-muted-foreground">
            其中 <span className="tabular font-semibold text-foreground">{forced}</span>{' '}
            次是对方失去耐心后强行升级——现实里这类诈骗往往在 2-3 轮内就跳到要钱，不会给你太多思考时间。
          </p>
        )}
      </div>

      <SusceptibilityChart points={points} />

      <div className="mt-7">
        <div className="flex items-baseline justify-between gap-3">
          <div className="type-eyebrow">逐轮情绪记录</div>
          <div className="font-mono text-[10px] tracking-wide text-neutral-500">
            点开看五个维度的读数
          </div>
        </div>
        <ol className="mt-3 border-l border-border">
          {points.map(p => (
            <TurnNode key={p.turn} point={p} />
          ))}
        </ol>
      </div>
    </section>
  );
}

function StatCell({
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
    <div className="bg-card px-3 py-3 md:px-4">
      <dt className="font-mono text-[10px] tracking-[0.12em] text-neutral-500">{label}</dt>
      <dd className={`tabular mt-1 font-serif text-[1.35rem] leading-none ${toneCls}`}>{value}</dd>
      <dd className="mt-1.5 text-[10.5px] leading-snug text-muted-foreground">{hint}</dd>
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
    <div className="mt-7">
      <div className="type-eyebrow">易受骗度 / 防御强度</div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-[2px] w-4 bg-danger" aria-hidden />
          易受骗度
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-[2px] w-4 bg-safe" aria-hidden />
          防御强度
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-px w-4 border-t border-dashed border-danger/60" aria-hidden />
          极危线 60%
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-2 h-auto w-full"
        role="img"
        aria-label="易受骗度与防御强度随轮次变化的曲线"
      >
        <defs>
          <linearGradient id="susFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--danger)" stopOpacity="0.16" />
            <stop offset="100%" stopColor="var(--danger)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* 横向参考线用折痕色，不用网格灰度——这是纸上的铅笔格 */}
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
          opacity="0.55"
        />

        <path d={areaPath} fill="url(#susFill)" />
        <path
          d={susPath}
          fill="none"
          stroke="var(--danger)"
          strokeWidth="1.75"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d={defPath}
          fill="none"
          stroke="var(--safe)"
          strokeWidth="1.75"
          strokeLinejoin="round"
          strokeLinecap="round"
          strokeDasharray="5 3"
        />

        {points.map((p, i) => (
          <g key={p.turn}>
            <circle cx={xOf(i)} cy={yOf(p.susceptibility)} r="2.5" fill="var(--danger)" />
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

function TurnNode({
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
    <li className="relative pb-3 pl-5 last:pb-0 md:pl-7">
      <span
        aria-hidden
        className={`absolute -left-[4.5px] top-2.5 h-2 w-2 rounded-full border ${
          isRisk ? 'border-danger bg-danger' : 'border-neutral-300 bg-background'
        }`}
      />
      <button
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="flex w-full items-baseline justify-between gap-3 py-1 text-left"
      >
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="shrink-0 font-mono text-[10.5px] tabular text-neutral-500">
            第 {String(point.turn).padStart(2, '0')} 轮
          </span>
          <span className="shrink-0 rounded-tag bg-muted px-1.5 py-0.5 text-[10px] text-foreground/70">
            {getStageGoal(point.stage).label}
          </span>
          {point.reason && (
            <span
              className={`inline-flex shrink-0 items-center gap-0.5 text-[10px] ${
                point.reason === 'rollback' ? 'text-safe' : 'text-warning'
              }`}
            >
              {point.reason === 'rollback' ? (
                <RotateCcw className="h-2.5 w-2.5" aria-hidden />
              ) : (
                <TrendingUp className="h-2.5 w-2.5" aria-hidden />
              )}
              {REASON_LABEL[point.reason]}
            </span>
          )}
          <span className="truncate text-[12.5px] text-foreground/70">{point.userText}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`tabular text-[11px] font-semibold ${isRisk ? 'text-danger' : 'text-foreground/60'}`}
          >
            {susPct}%
          </span>
          <ChevronDown
            className={`h-3 w-3 text-neutral-500 transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden
          />
        </div>
      </button>

      {open && (
        <div className="mb-2 mt-1.5 space-y-2 border-l border-border pl-3.5">
          {DIMENSIONS.map(({ key, label, cls }) => {
            const v = point.ev[key];
            return (
              <div key={key} className="flex items-center gap-2">
                <span className="w-12 shrink-0 font-mono text-[9.5px] tracking-wide text-neutral-500">
                  {label}
                </span>
                <div className="h-1 flex-1 bg-muted">
                  <div className={`h-full ${cls}`} style={{ width: `${Math.round(v * 100)}%` }} />
                </div>
                <span className="tabular w-8 shrink-0 text-right font-mono text-[10px] text-muted-foreground">
                  {Math.round(v * 100)}%
                </span>
              </div>
            );
          })}
          <div className="flex items-center gap-1.5 pt-0.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3 w-3 text-safe" aria-hidden />
            本轮防守强度{' '}
            <span className="tabular font-semibold text-foreground/80">
              {Math.round(point.defense * 100)}%
            </span>
          </div>
        </div>
      )}
    </li>
  );
}

/** 供报告页判断是否需要渲染心理区块 */
export function hasPsychologyData(snapshot: { psychology?: PsychologySnapshot }): boolean {
  return !!snapshot.psychology && snapshot.psychology.history.length > 0;
}
