import { cn } from './cn';

// 移植自 lucian #453 Thinking text + #439 Skeleton (MIT)：等待态只动 opacity（shimmer），
// 不换骨架；LLM 降级节点图时挂「离线演练」Badge 而非 Loading。

export function ThinkingText({ children = '思考中', className }: { children?: string; className?: string }) {
  return (
    <span
      role="status"
      aria-live="polite"
      className={cn('loading-shimmer text-sm text-[var(--moon-dim)]', className)}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('loading-shimmer block rounded-[var(--radius)] bg-[var(--night-2)]', className)}
    />
  );
}
