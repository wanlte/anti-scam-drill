'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, ShieldAlert, RotateCcw } from 'lucide-react';
import type { StageTransition, StageTransitionReason } from '@/lib/psychology/types';
import { getStageGoal } from '@/lib/psychology/stageGoals';

interface StageTransitionNoticeProps {
  transition: StageTransition | null;
  /** 提示停留时长（毫秒），默认 4 秒后自动淡出 */
  duration?: number;
}

// 阶段转换提示条。
// 训练价值在于"让你意识到自己刚被推进了一层"，所以这里只做提醒，不做评判：
// 前进用警示色（说明对方得手了一步），回退用安全色（说明你顶住了）。

const REASON_TEXT: Record<StageTransitionReason, string> = {
  emotion: '你的回应让对方判断可以继续推进',
  turn: '对方没耐心继续铺垫，直接升级施压',
  rollback: '你的警觉让对方退回了上一阶段',
};

export function StageTransitionNotice({ transition, duration = 4000 }: StageTransitionNoticeProps) {
  if (!transition) return null;
  // key 让每次新转换都重建内部计时器，无需在 effect 里同步 setState
  return (
    <NoticeBody
      key={`${transition.turn}-${transition.from}-${transition.to}`}
      transition={transition}
      duration={duration}
    />
  );
}

function NoticeBody({ transition, duration }: { transition: StageTransition; duration: number }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setHidden(true), duration);
    return () => clearTimeout(timer);
  }, [duration]);

  if (hidden) return null;

  const isRollback = transition.reason === 'rollback';
  const fromLabel = getStageGoal(transition.from).label;
  const toLabel = getStageGoal(transition.to).label;
  const Icon = isRollback ? RotateCcw : ShieldAlert;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-control border px-3 py-2 text-xs animate-in fade-in slide-in-from-top-1 ${
        isRollback
          ? 'border-safe/30 bg-safe-soft text-safe'
          : 'border-warning/30 bg-warning-soft text-warning'
      }`}
    >
      <div className="flex items-center gap-2 font-medium">
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span className="shrink-0">第 {transition.turn} 轮 · 话术链阶段变化</span>
      </div>
      <div className="mt-1 flex items-center gap-1.5 pl-5 text-foreground/80">
        <span className="font-medium text-foreground">{fromLabel}</span>
        <ArrowRight className="h-3 w-3 opacity-60" />
        <span className="font-semibold text-foreground">{toLabel}</span>
      </div>
      <div className="mt-0.5 pl-5 text-[11px] leading-5 opacity-80">
        {REASON_TEXT[transition.reason] ?? '对方调整了话术'}
      </div>
    </div>
  );
}
