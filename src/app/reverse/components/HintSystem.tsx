'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { SignalId } from '@/lib/types';
import type { ReverseSession } from '@/lib/engine/reverse';
import { getReverseCaseBrief } from '@/lib/engine/reverse';
import { SIGNAL_MAP } from '@/data/signals';
import type { DifficultyLevel } from '@/lib/gamification/difficulty';
import { DIFFICULTY_CONFIG } from '@/lib/gamification/difficulty';
import { selectReverseHint, type ReverseHintType } from '@/lib/reverse/selectReverseHint';

// 反转提示系统。Bug③ 修复：旧版 Props.stage 从未被调用方传入，阶段分支是死代码；
// 现在改为传入 session，提示内容由纯函数 selectReverseHint 按剧情（coveredStages/
// dangerScore/难度）动态选档，组件内只保留信号 toast 与渲染。
// 旧版的受害者防守视角文案表（"不继续私聊…"）已删除——反转中用户是攻方。

const RING_STYLE: Record<ReverseHintType, string> = {
  progress: 'border-[var(--gold)]/20 bg-[var(--gold)]/5',
  caution: 'border-warning/40 bg-warning-soft',
  danger: 'border-danger/40 bg-danger-soft',
  pacing: 'border-safe/30 bg-muted',
};

interface Props {
  signals: SignalId[];
  session: ReverseSession;
  difficulty: DifficultyLevel;
  turnCount: number;
}

export function HintSystem({ signals, session, difficulty, turnCount }: Props) {
  const [showToast, setShowToast] = useState(false);
  const config = DIFFICULTY_CONFIG[difficulty];

  const brief = getReverseCaseBrief(session);
  const hint = brief ? selectReverseHint(session, brief.analysis.chain, difficulty) : null;

  // 信号 toast：轮次变化时按 hintFrequency 概率重新判定（Math.random 放这里，
  // 渲染期必须保持纯函数——lint react-hooks/purity）
  useEffect(() => {
    // 轮次变化时重新掷骰；随机判定只能在 effect 里做。
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShowToast(signals.length > 0 && Math.random() < config.hintFrequency);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turnCount]);

  if (!hint && !showToast) return null;

  return (
    <div className="space-y-2 px-4 py-2">
      {hint && (
        <div className={`rounded-night border px-3 py-2 text-xs ${RING_STYLE[hint.type]}`} role="status">
          <div className="font-medium text-foreground">{hint.title}</div>
          <div className="text-muted-foreground">{hint.text}</div>
          {hint.detailed && (
            <div className="mt-1 border-t border-border/60 pt-1 text-xs leading-[1.7] text-muted-foreground">
              {hint.detailed}
            </div>
          )}
        </div>
      )}
      {showToast && (
        <div className="flex items-start gap-2 rounded-night border border-[var(--gold)]/20 bg-[var(--gold)]/5 px-3 py-2 text-xs animate-in fade-in slide-in-from-top-2">
          <div className="flex-1">
            <div className="font-medium text-foreground">🔍 检测到信号</div>
            <div className="text-muted-foreground">
              对方话语包含：{signals.map(s => SIGNAL_MAP[s]?.label ?? s).join('、')}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowToast(false)}
            className="shrink-0 text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
