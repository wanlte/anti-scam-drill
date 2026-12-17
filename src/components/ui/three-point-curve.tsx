import type { QuizPhase } from '@/lib/types';
import { Tooltip } from './tooltip';

// 定制手写 SVG（禁图表库）：pre/post/retention 三点同坐标轴，
// 缺格 = 图上一格空洞（召回视觉钩子），不补 0；Δ 与单项同屏同轴。

export interface CurvePoint {
  phase: QuizPhase;
  percent: number;
  at?: string;
}

const PHASES: Array<{ phase: QuizPhase; label: string }> = [
  { phase: 'pre', label: '前测' },
  { phase: 'post', label: '后测' },
  { phase: 'retention', label: '留存' },
];

const X = [24, 150, 276];
const W = 300;
const H = 170;
const TOP = 20;
const BOTTOM = 140;

function y(percent: number) {
  return BOTTOM - (Math.max(0, Math.min(100, percent)) / 100) * (BOTTOM - TOP);
}

export function ThreePointCurve({
  points,
  missing = [],
  className,
}: {
  points: CurvePoint[];
  missing?: QuizPhase[];
  className?: string;
}) {
  const byPhase = new Map(points.map((p) => [p.phase, p]));
  const present = PHASES.map((p, i) => {
    const point = byPhase.get(p.phase);
    return point && !missing.includes(p.phase) ? { ...point, x: X[i], y: y(point.percent) } : null;
  });
  const segments: Array<[number, number]> = [];
  for (let i = 0; i < present.length - 1; i += 1) {
    const a = present[i];
    const b = present[i + 1];
    if (a && b) segments.push([a.x, a.y]);
  }

  return (
    <div className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="前测、后测与留存三点曲线">
        {[0, 25, 50, 75, 100].map((g) => (
          <g key={g}>
            <line
              x1={12}
              x2={W - 12}
              y1={y(g)}
              y2={y(g)}
              stroke="var(--night-line)"
              strokeWidth="1"
              strokeDasharray={g === 0 ? undefined : '2 4'}
            />
            <text x={2} y={y(g) + 3} fontSize="8" fill="var(--moon-faint)">
              {g}
            </text>
          </g>
        ))}
        {present.map((p, i) => {
          const next = present[i + 1];
          if (!p || !next) return null;
          return (
            <line
              key={`seg-${i}`}
              x1={p.x}
              y1={p.y}
              x2={next.x}
              y2={next.y}
              stroke="var(--gold)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          );
        })}
        {PHASES.map((phase, i) => {
          const point = present[i];
          const isMissing = missing.includes(phase.phase) || !byPhase.get(phase.phase);
          return (
            <g key={phase.phase}>
              <line x1={X[i]} x2={X[i]} y1={TOP} y2={BOTTOM + 6} stroke="var(--night-line)" strokeWidth="1" />
              <text x={X[i]} y={H - 4} textAnchor="middle" fontSize="9" fill="var(--moon-dim)">
                {phase.label}
              </text>
              {isMissing ? (
                <circle
                  cx={X[i]}
                  cy={BOTTOM}
                  r="5"
                  fill="none"
                  stroke="var(--moon-faint)"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
              ) : (
                <circle cx={X[i]} cy={point!.y} r="4" fill="var(--gold)" />
              )}
            </g>
          );
        })}
      </svg>
      <ul className="mt-2 grid grid-cols-3 gap-2 text-xs">
        {PHASES.map((phase) => {
          const point = byPhase.get(phase.phase);
          const gone = missing.includes(phase.phase) || !point;
          return (
            <li key={phase.phase} className="text-[var(--moon-dim)]">
              <Tooltip
                content={
                  gone
                    ? `${phase.label}未测（缺格）`
                    : `${phase.label} · ${point!.percent}%${point!.at ? ` · ${point!.at}` : ''}`
                }
              >
                <span tabIndex={0} className="inline-flex cursor-help flex-col gap-0.5">
                  <span>{phase.label}</span>
                  <span className="tabular font-mono text-[var(--moon)]">
                    {gone ? '未测（缺格）' : `${point!.percent}%`}
                  </span>
                </span>
              </Tooltip>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export type { CurvePoint as ThreePointCurvePoint };
