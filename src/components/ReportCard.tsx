'use client';

import type { DrillMetrics, RiskLevel } from '@/lib/types';

const LEVEL_STYLE: Record<RiskLevel, { bg: string; text: string; label: string }> = {
  safe: { bg: 'bg-safe/10', text: 'text-safe', label: '优秀' },
  warning: { bg: 'bg-warning/10', text: 'text-warning', label: '良好' },
  danger: { bg: 'bg-danger/10', text: 'text-danger', label: '警惕' },
  critical: { bg: 'bg-danger', text: 'text-danger-foreground', label: '高风险' },
};

interface ReportCardProps {
  metrics: DrillMetrics;
}

export function ReportCard({ metrics }: ReportCardProps) {
  const style = LEVEL_STYLE[metrics.level];

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      {/* 顶部大数字 + 等级 */}
      <div className={`px-6 py-8 text-center ${style.bg}`}>
        <div className="text-xs text-neutral-500 mb-2">反诈综合评分</div>
        <div className={`text-5xl font-bold tabular-nums ${style.text}`}>{metrics.score}</div>
        <div className={`mt-2 inline-block rounded-full px-3 py-1 text-sm font-medium ${style.bg} ${style.text} border border-current/20`}>
          {style.label}
        </div>
        <div className="mt-4 text-sm text-neutral-600">{metrics.summary}</div>
      </div>

      {/* 四指标 */}
      <div className="px-6 py-5 grid grid-cols-2 md:grid-cols-4 gap-4 border-b border-border">
        <MetricBlock label="独立识别率" value={`${Math.round(metrics.metrics.recognitionRate * 100)}%`} />
        <MetricBlock label="挽回率" value={`${Math.round(metrics.metrics.recoveryRate * 100)}%`} />
        <MetricBlock label="暴露深度" value={`${Math.round((1 - metrics.metrics.exposureDepth) * 100)}%`} hint="越高越好" />
        <MetricBlock
          label="资产层漏检"
          value={metrics.metrics.assetMiss === 1 ? '有漏检' : '无漏检'}
          valueClass={metrics.metrics.assetMiss === 1 ? 'text-danger' : 'text-safe'}
        />
      </div>

      {/* 唯一建议 */}
      <div className="px-6 py-5">
        <div className="text-xs text-neutral-500 mb-2">本次唯一建议</div>
        <div className="text-base leading-relaxed">{metrics.uniqueAdvice}</div>
      </div>
    </div>
  );
}

function MetricBlock({ label, value, hint, valueClass }: { label: string; value: string; hint?: string; valueClass?: string }) {
  return (
    <div>
      <div className="text-xs text-neutral-500 mb-1">{label}</div>
      <div className={`text-2xl font-semibold tabular-nums ${valueClass ?? ''}`}>{value}</div>
      {hint && <div className="text-xs text-neutral-400 mt-0.5">{hint}</div>}
    </div>
  );
}
