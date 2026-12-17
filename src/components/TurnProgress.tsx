'use client';

interface TurnProgressProps {
  currentNodeIndex: number;
  totalNodes: number;
  label?: string;
}

// 演练进度条：显示当前诱导树走到哪一步。
// 训练中默认不显示节点内容（设计文档 §2.2 演练沉默），只显示进度。
//
// 视觉：一条 h-1 的纸色轨道 + 墨色填充，不画彩色胶囊点。
// 轮次用等宽数字——它会被反复看，必须不跳字。

export function TurnProgress({ currentNodeIndex, totalNodes, label }: TurnProgressProps) {
  const total = Math.max(1, totalNodes);
  const done = Math.min(Math.max(currentNodeIndex, 0), total);
  const pct = (done / total) * 100;

  return (
    <div className="flex items-center gap-3">
      <span className="shrink-0 text-xs tracking-wide text-muted-foreground">
        {label ?? '诱导进度'}
      </span>
      <div className="relative h-1 flex-1 overflow-hidden rounded-night bg-muted">
        <div
          className="h-full bg-[var(--gold)] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="tabular shrink-0 font-mono text-xs text-[var(--moon-faint)]">
        {currentNodeIndex + 1}/{totalNodes}
      </span>
    </div>
  );
}
