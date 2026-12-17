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
//
// 视觉：一条极简横条，左侧 2px 朱砂/青瓷竖线 + 淡底。
// 不用渐变，也不用整块彩色背景——那会让提示看起来像"庆祝"。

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
      className={`border-l-2 py-2 pl-3 pr-2 ${
        isRollback
          ? 'border-l-safe bg-safe-soft'
          : 'border-l-accent bg-[var(--gold-soft)]'
      }`}
    >
      <div className="flex items-center gap-2 text-xs font-medium tracking-wide">
        <Icon className={`h-3.5 w-3.5 shrink-0 ${isRollback ? 'text-safe' : 'text-accent'}`} />
        <span className="shrink-0 text-muted-foreground">
          第 <span className="tabular font-mono">{transition.turn}</span> 轮 · 话术链阶段变化
        </span>
      </div>
      <div className="mt-1 flex items-center gap-1.5 pl-5 text-[12.5px]">
        <span className="text-muted-foreground">{fromLabel}</span>
        <ArrowRight className="h-3 w-3 shrink-0 text-[var(--moon-faint)]" />
        <span className="font-medium text-foreground">{toLabel}</span>
      </div>
      <div className="mt-0.5 pl-5 text-xs leading-5 text-muted-foreground">
        {REASON_TEXT[transition.reason] ?? '对方调整了话术'}
      </div>
    </div>
  );
}
