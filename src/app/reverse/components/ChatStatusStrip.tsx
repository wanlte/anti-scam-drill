'use client';

interface Props {
  dangerScore: number;
  threshold: number;
  turns: number;
  maxTurns: number;
}

// 状态条：两个数字 + 一条进度。它承担的是仪表盘职责，不该抢对话的注意力——
// 所以压低到 32px 高、用 3px 细槽、数字等宽，标签用 10.5px 档案体。
export function ChatStatusStrip({ dangerScore, threshold, turns, maxTurns }: Props) {
  const pct = Math.min(100, Math.round((dangerScore / threshold) * 100));
  const barColor = pct >= 80 ? 'bg-danger' : pct >= 50 ? 'bg-warning' : 'bg-foreground/40';
  const critical = pct >= 80;

  return (
    <div className="flex items-center gap-3 border-b border-border bg-muted/40 px-4 py-2">
      <span
        className={`shrink-0 font-mono text-xs tracking-[0.12em] ${
          critical ? 'text-danger' : 'text-[var(--moon-faint)]'
        }`}
      >
        警惕值
      </span>
      <div className="h-[3px] flex-1 overflow-hidden rounded-night bg-[var(--moon-faint)]">
        <div
          className={`h-full transition-all duration-300 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span
        className={`tabular shrink-0 font-mono text-xs ${
          critical ? 'font-medium text-danger' : 'text-muted-foreground'
        }`}
      >
        {dangerScore.toFixed(1)}/{threshold}
      </span>
      <span className="h-3 w-px shrink-0 bg-border" aria-hidden />
      <span className="tabular shrink-0 font-mono text-xs text-muted-foreground">
        {turns}/{maxTurns} 轮
      </span>
    </div>
  );
}
