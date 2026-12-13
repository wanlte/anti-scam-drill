'use client';

import { useMemo } from 'react';
import { Brain, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { PsychologyState } from '@/lib/psychology/types';
import type { EmotionVector } from '@/lib/psychology/types';
import {
  computeSusceptibility,
  computeDefenseStrength,
  computeRiskLevel,
} from '@/lib/psychology/utils';
import { getStageGoal } from '@/lib/psychology/stageGoals';

interface PsychologyDashboardProps {
  state: PsychologyState;
}

// 5 维雷达图：一屏之内看清"骗子把你推到了什么形状"。
// 配色全部走项目语义变量（primary/warning/danger/safe + border/muted），
// 不再硬编码 blue-500 这类色阶，保证与整体蓝灰调性一致。

const DIMENSIONS: {
  key: keyof EmotionVector;
  label: string;
  /** 语义色 token，用于轴标签与数据点 */
  color: string;
}[] = [
  { key: 'trust', label: '信任', color: 'var(--primary)' },
  { key: 'fear', label: '恐惧', color: 'var(--warning)' },
  { key: 'hesitation', label: '犹豫', color: 'var(--warning-light)' },
  { key: 'vigilance', label: '警觉', color: 'var(--safe)' },
  { key: 'sunk_cost', label: '沉没成本', color: 'var(--danger)' },
];

const RISK_STYLE: Record<
  ReturnType<typeof computeRiskLevel>,
  { label: string; cls: string }
> = {
  safe: { label: '安全', cls: 'text-safe border-safe/30 bg-safe-soft' },
  warning: { label: '注意', cls: 'text-warning border-warning/30 bg-warning-soft' },
  danger: { label: '危险', cls: 'text-danger border-danger/30 bg-danger-soft' },
  critical: { label: '极危', cls: 'text-danger-foreground border-danger bg-danger' },
};

export function PsychologyDashboard({ state }: PsychologyDashboardProps) {
  const { emotionVector, currentStage, turnCount } = state;
  const susceptibility = computeSusceptibility(emotionVector);
  const defenseStrength = computeDefenseStrength(emotionVector);
  const riskLevel = computeRiskLevel(emotionVector);
  const stageGoal = getStageGoal(currentStage);
  const risk = RISK_STYLE[riskLevel];

  return (
    <div className="rounded-card border border-border bg-card px-4 py-3 shadow-soft">
      {/* 顶栏：阶段 · 风险 · 轮次 */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
          <Brain className="h-3.5 w-3.5 text-primary shrink-0" />
          <span className="shrink-0">对方阶段</span>
          <span className="rounded-tag bg-primary-soft px-1.5 py-0.5 font-medium text-primary">
            {stageGoal.label}
          </span>
          <span className="shrink-0 tabular-nums opacity-70">T{turnCount}</span>
        </div>
        <span
          className={`shrink-0 rounded-tag border px-2 py-0.5 text-[11px] font-medium ${risk.cls}`}
        >
          {risk.label}
        </span>
      </div>

      <div className="mt-2 flex items-center gap-4">
        {/* 雷达图 */}
        <div className="shrink-0">
          <RadarChart vector={emotionVector} />
        </div>

        {/* 右侧读数 */}
        <div className="flex-1 min-w-0 space-y-2">
          <Readout
            label="易受骗指数"
            value={Math.round(susceptibility * 100)}
            tone={
              susceptibility >= 0.6 ? 'danger'
              : susceptibility >= 0.4 ? 'warning'
              : susceptibility >= 0.2 ? 'muted'
              : 'safe'
            }
          />
          <Readout
            label="防御强度"
            value={Math.round(defenseStrength * 100)}
            tone={defenseStrength >= 0.6 ? 'safe' : 'muted'}
          />

          {/* 5 维精确读数：雷达图看形状，这里看具体数值 */}
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 border-t border-border">
            {DIMENSIONS.map(({ key, label, color }) => (
              <div key={key} className="flex items-center gap-1.5 text-[11px]">
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ background: color }}
                />
                <span className="truncate text-muted-foreground">{label}</span>
                <span className="ml-auto tabular-nums text-foreground/80">
                  {Math.round(emotionVector[key] * 100)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 阶段防守出口：告诉用户当前这一步该做什么，而不只是打分 */}
      <div className="mt-2 flex items-start gap-1.5 rounded-control bg-muted/50 px-2.5 py-1.5">
        {defenseStrength >= susceptibility
          ? <ShieldCheck className="h-3 w-3 mt-0.5 shrink-0 text-safe" />
          : <ShieldAlert className="h-3 w-3 mt-0.5 shrink-0 text-warning" />}
        <span className="text-[11px] leading-4 text-foreground/70">
          {stageGoal.exitPoint}
        </span>
      </div>
    </div>
  );
}

function Readout({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: 'safe' | 'warning' | 'danger' | 'muted';
}) {
  const cls =
    tone === 'danger' ? 'text-danger'
    : tone === 'warning' ? 'text-warning'
    : tone === 'safe' ? 'text-safe'
    : 'text-foreground/70';
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className={`text-base font-semibold tabular-nums leading-none ${cls}`}>
        {value}
        <span className="ml-0.5 text-[10px] font-normal opacity-60">%</span>
      </span>
    </div>
  );
}

const SIZE = 132;
const CENTER = SIZE / 2;
const RADIUS = 46;
const RINGS = [0.25, 0.5, 0.75, 1];

function RadarChart({ vector }: { vector: EmotionVector }) {
  const { axes, polygon, dots, ringPaths } = useMemo(() => {
    const n = DIMENSIONS.length;
    // 从正上方开始，顺时针排布 5 根轴
    const angleOf = (i: number) => (Math.PI * 2 * i) / n - Math.PI / 2;
    const pointAt = (i: number, ratio: number) => {
      const a = angleOf(i);
      return {
        x: CENTER + Math.cos(a) * RADIUS * ratio,
        y: CENTER + Math.sin(a) * RADIUS * ratio,
      };
    };

    // 网格环：按比例缩放的闭合多边形
    const ringPaths = RINGS.map(ratio =>
      Array.from({ length: n }, (_, i) => {
        const p = pointAt(i, ratio);
        return `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)},${p.y.toFixed(2)}`;
      }).join(' ') + ' Z',
    );

    const axes = Array.from({ length: n }, (_, i) => ({
      end: pointAt(i, 1),
      labelPoint: pointAt(i, 1.28),
      dim: DIMENSIONS[i],
    }));

    const dots = DIMENSIONS.map((dim, i) => {
      const v = Math.max(0, Math.min(1, vector[dim.key]));
      return { ...pointAt(i, v), dim, value: v };
    });

    const polygon = dots
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)},${p.y.toFixed(2)}`)
      .join(' ') + ' Z';

    return { axes, polygon, dots, ringPaths };
  }, [vector]);

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      width={SIZE}
      height={SIZE}
      role="img"
      aria-label="五维心理状态雷达图"
      className="overflow-visible"
    >
      {/* 网格 */}
      {ringPaths.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke="var(--border)"
          strokeWidth={i === ringPaths.length - 1 ? 1 : 0.75}
        />
      ))}

      {/* 轴线 */}
      {axes.map(({ end }, i) => (
        <line
          key={i}
          x1={CENTER}
          y1={CENTER}
          x2={end.x}
          y2={end.y}
          stroke="var(--border)"
          strokeWidth="0.75"
        />
      ))}

      {/* 数据多边形 */}
      <path
        d={polygon}
        fill="var(--primary)"
        fillOpacity="0.16"
        stroke="var(--primary)"
        strokeWidth="1.5"
        strokeLinejoin="round"
        style={{ transition: 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)' }}
      />

      {/* 数据点 */}
      {dots.map(({ x, y, dim }) => (
        <circle
          key={dim.key}
          cx={x}
          cy={y}
          r="2.4"
          fill={dim.color}
          style={{ transition: 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)' }}
        />
      ))}

      {/* 轴标签 */}
      {axes.map(({ labelPoint, dim }) => (
        <text
          key={dim.key}
          x={labelPoint.x}
          y={labelPoint.y}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="9"
          fill={dim.color}
          fontWeight="500"
        >
          {dim.label}
        </text>
      ))}
    </svg>
  );
}
