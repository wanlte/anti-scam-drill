'use client';

interface Props {
  dangerScore: number;
  threshold: number;
  turns: number;
  maxTurns: number;
}

export function ChatStatusStrip({ dangerScore, threshold, turns, maxTurns }: Props) {
  const pct = Math.min(100, Math.round((dangerScore / threshold) * 100));
  const barColor = pct >= 80 ? 'bg-danger' : pct >= 50 ? 'bg-warning' : 'bg-primary';

  return (
    <div className="flex items-center gap-3 border-b border-border/60 bg-card px-4 py-1.5">
      <span className="shrink-0 text-[11px] text-muted-foreground">警惕值</span>
      <div className="h-1 flex-1 overflow-hidden rounded-full bg-neutral-200">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={`shrink-0 text-[11px] tabular-nums ${pct >= 80 ? 'text-danger font-medium' : 'text-muted-foreground'}`}>
        {dangerScore.toFixed(1)}/{threshold}
      </span>
      <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
        {turns}/{maxTurns} 轮
      </span>
    </div>
  );
}
