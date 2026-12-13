'use client';

import type { PsychologyState } from '@/lib/psychology/types';
import { computeSusceptibility, computeRiskLevel } from '@/lib/psychology/utils';
import { getStageGoal } from '@/lib/psychology/stageGoals';

interface PsychologyDashboardProps {
  state: PsychologyState;
}

const DIMENSION_CONFIG: {
  key: keyof PsychologyState['emotionVector'];
  label: string;
  colorClass: string;
}[] = [
  { key: 'trust', label: '信任', colorClass: 'bg-blue-500' },
  { key: 'fear', label: '恐惧', colorClass: 'bg-purple-500' },
  { key: 'hesitation', label: '犹豫', colorClass: 'bg-amber-500' },
  { key: 'vigilance', label: '警觉', colorClass: 'bg-cyan-500' },
  { key: 'sunk_cost', label: '沉没成本', colorClass: 'bg-slate-500' },
];

const RISK_COLOR_MAP: Record<string, string> = {
  safe: 'text-green-600',
  warning: 'text-yellow-600',
  danger: 'text-orange-600',
  critical: 'text-red-600',
};

const RISK_LABEL_MAP: Record<string, string> = {
  safe: '安全',
  warning: '注意',
  danger: '危险',
  critical: '极危',
};

export function PsychologyDashboard({ state }: PsychologyDashboardProps) {
  const { emotionVector, currentStage } = state;
  const susceptibility = computeSusceptibility(emotionVector);
  const riskLevel = computeRiskLevel(emotionVector);
  const stageGoal = getStageGoal(currentStage);
  const susceptibilityPercent = Math.round(susceptibility * 100);

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-neutral-700">心理状态仪表盘</h3>
        <span className={`text-xs font-medium ${RISK_COLOR_MAP[riskLevel]}`}>
          {RISK_LABEL_MAP[riskLevel]}
        </span>
      </div>

      {/* 5-dimension bar chart */}
      <div className="space-y-2">
        {DIMENSION_CONFIG.map(({ key, label, colorClass }) => {
          const value = emotionVector[key];
          const percent = Math.round(value * 100);
          return (
            <div key={key} className="flex items-center gap-2">
              <span className="w-16 text-xs text-neutral-500 text-right shrink-0">
                {label}
              </span>
              <div className="flex-1 h-3 bg-neutral-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${colorClass} transition-all duration-300`}
                  style={{ width: `${percent}%` }}
                />
              </div>
              <span className="w-10 text-xs text-neutral-600 text-right tabular-nums">
                {percent}%
              </span>
            </div>
          );
        })}
      </div>

      {/* Stage + Susceptibility */}
      <div className="flex items-center justify-between pt-2 border-t border-neutral-100">
        <div className="text-xs text-neutral-500">
          当前阶段：<span className="font-medium text-neutral-700">{stageGoal.label}</span>
        </div>
        <div className="text-xs text-neutral-500">
          易受骗指数：
          <span className={`font-semibold ${
            susceptibilityPercent >= 60 ? 'text-red-600' :
            susceptibilityPercent >= 40 ? 'text-orange-600' :
            susceptibilityPercent >= 20 ? 'text-yellow-600' :
            'text-green-600'
          }`}>
            {susceptibilityPercent}%
          </span>
        </div>
      </div>
    </div>
  );
}
