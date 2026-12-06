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
  verify: 'bg-primary',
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

export function TurnBubble({ turn, civilianAvatar, stageLabel }: Props) {
  const [open, setOpen] = useState(false);
  const hasDetail = Boolean(turn.aiSummary || turn.coachNote || turn.signals.length > 0 || turn.stages?.length);

  return (
    <div className="space-y-2">
      {/* 右侧：你输入的诱导话术 */}
      <div className="flex justify-end">
        <div className="max-w-[80%] rounded-2xl rounded-br-sm border border-danger/20 bg-danger/10 px-4 py-2.5 text-sm leading-relaxed">
          {turn.userText}
        </div>
      </div>

      {/* 左侧：AI 普通人回应 */}
      <div className="flex justify-start gap-2">
        <span className="mt-2 text-xl leading-none shrink-0">{civilianAvatar}</span>
        <div className="max-w-[85%]">
          <button
            type="button"
            onClick={() => hasDetail && setOpen(v => !v)}
            className={`w-full rounded-2xl rounded-bl-sm border bg-card px-4 py-2.5 text-left text-sm leading-relaxed transition ${
              hasDetail ? 'hover:border-primary/30 cursor-pointer' : 'cursor-default border-border'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mb-1">
              <span className={`h-1.5 w-1.5 rounded-full ${TIER_DOT[turn.tier]}`} />
              <span>{TIER_LABEL[turn.tier]}</span>
              {turn.assetHit && (
                <span className="ml-1 inline-flex items-center gap-0.5 rounded-tag bg-danger/10 px-1.5 py-0.5 text-[10px] text-danger">
                  <AlertTriangle className="h-3 w-3" />
                  资产层
                </span>
              )}
              {hasDetail && (
                <ChevronDown className={`ml-auto h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
              )}
            </div>
            <div>{turn.aiResponse}</div>

            {/* 拆解：默认收起，点击气泡展开 */}
            {open && hasDetail && (
              <div className="mt-2.5 space-y-2 border-t border-border pt-2.5 text-xs leading-relaxed text-muted-foreground">
                {turn.stages && turn.stages.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {turn.stages.map(id => (
                      <span key={id} className="rounded-tag bg-muted px-1.5 py-0.5 text-[10px]">
                        {stageLabel(id)}
                      </span>
                    ))}
                  </div>
                )}
                <div>{turn.aiSummary}</div>
                {turn.coachNote && (
                  <div className="rounded-control bg-primary-soft/50 p-2 text-primary">
                    教练：{turn.coachNote}
                  </div>
                )}
                {turn.signals.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {turn.signals.map(s => (
                      <span key={s} className="rounded-full border border-warning/30 bg-warning/10 px-2 py-0.5 text-[10px] text-warning">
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
