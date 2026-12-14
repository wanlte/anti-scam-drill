'use client';

import { useState } from 'react';
import { ChevronDown, AlertTriangle } from 'lucide-react';
import type { ReactionTier } from '@/lib/engine/reverse';
import type { CaseStageId } from '@/data/cases/types';

// 单轮对话记录（由 ReverseClient 定义并下发）
export interface Turn {
  id: number;
  userText: string;
  tier: ReactionTier;
  score: number;
  aiResponse: string;
  aiSummary: string;
  signals: string[];
  assetHit: boolean;
  llmMode: boolean;
  coachNote?: string;
  stages?: CaseStageId[];
}

// tier 语义：色点 + 文字，替代旧版 emoji + 整块底色
const TIER_DOT: Record<ReactionTier, string> = {
  normal: 'bg-neutral-300',
  hesitate: 'bg-warning',
  verify: 'bg-foreground/60',
  hangup: 'bg-danger',
};

const TIER_LABEL: Record<ReactionTier, string> = {
  normal: '没有明显警惕',
  hesitate: '开始犹豫',
  verify: '要求核实',
  hangup: '直接终止',
};

interface Props {
  turn: Turn;
  civilianAvatar: string;
  stageLabel: (id: CaseStageId) => string;
}

// 攻防两方的区分不靠颜色鲜艳度，靠"谁在纸面上"：
//   你（攻方）—— 朱砂左侧竖线 + 微凹纸面，像批注；
//   AI（守方）—— 白纸气泡 + 折痕边框，像回信。
// 两者都不再用旧的圆胶囊（24px 圆角与这套语言冲突）。
export function TurnBubble({ turn, civilianAvatar, stageLabel }: Props) {
  const [open, setOpen] = useState(false);
  const hasDetail = Boolean(turn.aiSummary || turn.coachNote || turn.signals.length > 0 || turn.stages?.length);

  return (
    <div className="space-y-2.5">
      {/* 右侧：你输入的诱导话术（攻方） */}
      <div className="flex justify-end">
        <div className="max-w-[80%]">
          <div className="mb-1 text-right font-mono text-[10px] tracking-[0.14em] text-danger/70">
            你 · 攻方
          </div>
          <div className="rounded-card rounded-br-tag border border-danger/25 border-l-2 border-l-danger/60 bg-danger-soft/35 px-4 py-2.5 text-[13.5px] leading-[1.8]">
            {turn.userText}
          </div>
        </div>
      </div>

      {/* 左侧：AI 普通人回应（守方） */}
      <div className="flex justify-start gap-2">
        <span className="mt-5 shrink-0 text-lg leading-none">{civilianAvatar}</span>
        <div className="max-w-[85%]">
          <div className="mb-1 font-mono text-[10px] tracking-[0.14em] text-neutral-500">
            对方 · 守方
          </div>
          <button
            type="button"
            onClick={() => hasDetail && setOpen(v => !v)}
            className={`w-full rounded-card rounded-bl-tag border border-border bg-card px-4 py-2.5 text-left text-[13.5px] leading-[1.8] transition-colors ${
              hasDetail ? 'cursor-pointer hover:border-neutral-300' : 'cursor-default'
            }`}
          >
            <div className="mb-1 flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
              <span className={`h-1.5 w-1.5 rounded-full ${TIER_DOT[turn.tier]}`} />
              <span>{TIER_LABEL[turn.tier]}</span>
              {turn.assetHit && (
                <span className="ml-1 inline-flex items-center gap-0.5 rounded-tag border border-danger/40 px-1.5 py-0.5 text-[9.5px] tracking-wide text-danger">
                  <AlertTriangle className="h-2.5 w-2.5" />
                  触及资产层
                </span>
              )}
              {hasDetail && (
                <ChevronDown
                  className={`ml-auto h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
                />
              )}
            </div>
            <div>{turn.aiResponse}</div>

            {/* 拆解：默认收起，点击气泡展开 */}
            {open && hasDetail && (
              <div className="mt-2.5 space-y-2 border-t border-border pt-2.5 text-[11.5px] leading-[1.8] text-muted-foreground">
                {turn.stages && turn.stages.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {turn.stages.map(id => (
                      <span
                        key={id}
                        className="rounded-tag bg-muted px-1.5 py-0.5 font-mono text-[10px] tracking-wide"
                      >
                        {stageLabel(id)}
                      </span>
                    ))}
                  </div>
                )}
                <div>{turn.aiSummary}</div>
                {turn.coachNote && (
                  <div className="border-l-2 border-accent/50 pl-2.5 text-foreground/80">
                    <span className="font-mono text-[10px] tracking-wider text-accent">教练</span>{' '}
                    {turn.coachNote}
                  </div>
                )}
                {turn.signals.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {turn.signals.map(s => (
                      <span
                        key={s}
                        className="rounded-tag border border-warning/35 px-1.5 py-0.5 text-[10px] text-warning"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
