'use client';

interface TurnProgressProps {
  currentNodeIndex: number;
  totalNodes: number;
  label?: string;
}

// 演练进度条：显示当前诱导树走到哪一步。
// 训练中默认不显示节点内容（设计文档 §2.2 演练沉默），只显示进度。

export function TurnProgress({ currentNodeIndex, totalNodes, label }: TurnProgressProps) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <div className="text-neutral-500">{label ?? '诱导进度'}</div>
      <div className="flex items-center gap-1">
        {Array.from({ length: totalNodes }).map((_, i) => (
          <span
            key={i}
            className={`inline-block h-2 w-6 rounded-full transition-colors ${
              i < currentNodeIndex
                ? 'bg-primary'
                : i === currentNodeIndex
                ? 'bg-primary-light'
                : 'bg-neutral-200'
            }`}
          />
        ))}
      </div>
      <div className="text-neutral-500 tabular-nums">
        {currentNodeIndex + 1}/{totalNodes}
      </div>
    </div>
  );
}
