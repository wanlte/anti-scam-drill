'use client';

import type { DrillMetrics, RiskLevel } from '@/lib/types';
import { TrendingUp } from 'lucide-react';

const LEVEL_STYLE: Record<RiskLevel, { tint: string; text: string; ring: string; label: string }> = {
  safe: { tint: 'bg-safe-soft', text: 'text-safe', ring: 'ring-safe/20', label: '优秀' },
  warning: { tint: 'bg-warning-soft', text: 'text-warning', ring: 'ring-warning/20', label: '良好' },
  danger: { tint: 'bg-danger-soft', text: 'text-danger', ring: 'ring-danger/20', label: '警惕' },
  critical: { tint: 'bg-danger', text: 'text-danger-foreground', ring: 'ring-danger/30', label: '高风险' },
};

interface ReportCardProps {
  metrics: DrillMetrics;
}

export function ReportCard({ metrics }: ReportCardProps) {
  const style = LEVEL_STYLE[metrics.level];

  return (
    <div className="rounded-card border border-border bg-card overflow-hidden shadow-soft">
      {/* 顶部大数字 + 等级 */}
      <div className={`px-6 py-10 text-center ${style.tint}`}>
        <div className="text-xs text-muted-foreground mb-3 tracking-wide">反诈综合评分</div>
        <div className="flex items-end justify-center gap-2">
          <span className={`text-6xl font-semibold tabular-nums tracking-tight ${style.text}`}>
            {metrics.score}
          </span>
          <span className="text-sm text-muted-foreground mb-2">/ 100</span>
        </div>
        <div className={`mt-3 inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${style.text} ring-1 ${style.ring}`}>
          {style.label}
        </div>
        <p className="mt-4 text-sm text-foreground/70 max-w-md mx-auto leading-relaxed">{metrics.summary}</p>
      </div>

      {/* 四指标 */}
      <div className="px-6 py-6 grid grid-cols-2 md:grid-cols-4 gap-5 border-b border-border">
        <MetricBlock label="独立识别率" value={`${Math.round(metrics.metrics.recognitionRate * 100)}%`} />
        <MetricBlock label="挽回率" value={`${Math.round(metrics.metrics.recoveryRate * 100)}%`} />
        <MetricBlock
          label="暴露深度"
          value={`${Math.round((1 - metrics.metrics.exposureDepth) * 100)}%`}
          hint="越高越好"
        />
        <MetricBlock
          label="资产层漏检"
          value={metrics.metrics.assetMiss === 1 ? '有漏检' : '无漏检'}
          valueClass={metrics.metrics.assetMiss === 1 ? 'text-danger' : 'text-safe'}
        />
      </div>

      {/* 唯一建议 */}
      <div className="px-6 py-5">
        <div className="text-xs text-muted-foreground mb-2 flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5" />
          本次唯一建议
        </div>
        <div className="text-base leading-relaxed text-foreground/85">{metrics.uniqueAdvice}</div>
      </div>
    </div>
  );
}

function MetricBlock({
  label,
  value,
  hint,
  valueClass,
}: {
  label: string;
  value: string;
  hint?: string;
  valueClass?: string;
}) {
  return (
    <div>
      <div className="text-xs text-muted-foreground mb-1.5">{label}</div>
      <div className={`text-2xl font-semibold tabular-nums tracking-tight ${valueClass ?? 'text-foreground'}`}>
        {value}
      </div>
      {hint && <div className="text-xs text-neutral-400 mt-1">{hint}</div>}
    </div>
  );
}
