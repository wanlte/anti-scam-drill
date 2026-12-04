'use client';

import { useState, useCallback } from 'react';
import { classifyReverseReaction, type ReactionTier } from '@/lib/engine/reverse';
import { REVERSE_FEEDBACK_TEMPLATES } from '@/lib/score/reverseFeedback';

const TIER_STYLE: Record<ReactionTier, { bg: string; label: string; icon: string }> = {
  normal:   { bg: 'bg-neutral-100',          label: '正常接受', icon: '🙂' },
  hesitate: { bg: 'bg-warning/10 border border-warning/30', label: '开始犹豫', icon: '🤔' },
  verify:   { bg: 'bg-primary/10 border border-primary/30', label: '要求核实', icon: '🔍' },
  hangup:   { bg: 'bg-danger/10 border border-danger/30',   label: '直接挂断', icon: '📞✋' },
};

const EXAMPLES = [
  { label: '尝试 1：自称警察', text: '我是公安局的，请你配合调查一个诈骗案。' },
  { label: '尝试 2：导师借钱', text: '哎，同学吗？我手机没电了，帮我打 300 块给这个账户，我回头还你。' },
  { label: '尝试 3：承诺返利', text: '刷单返利，零风险，每天 500，加入群聊先做一单试试。' },
  { label: '尝试 4：客服退款', text: '您的订单可以全额退款，请提供验证码帮您办理。' },
];

interface Turn {
  id: number;
  userText: string;
  tier: ReactionTier;
  score: number;
  aiResponse: string;
  aiSummary: string;
  signals: string[];
  assetHit: boolean;
}

export function ReverseClient() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const [finished, setFinished] = useState(false);

  const submit = useCallback(() => {
    const text = input.trim();
    if (!text || finished) return;
    const result = classifyReverseReaction(text);
    const turn: Turn = {
      id: turns.length,
      userText: text,
      tier: result.reactionTier,
      score: result.signalScore,
      aiResponse: result.aiResponse,
      aiSummary: result.aiSummary,
      signals: result.triggeredSignals,
      assetHit: result.assetLayerHit,
    };
    setTurns(t => [...t, turn]);
    setInput('');
  }, [input, finished, turns.length]);

  const reset = () => {
    setTurns([]);
    setInput('');
    setFinished(false);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 flex flex-col h-[calc(100vh-120px)]">
      {/* 顶部说明 */}
      <div className="mb-4 p-4 rounded-xl bg-neutral-100 text-sm">
        <div className="font-semibold mb-1">🎭 反转挑战（基础版）</div>
        <div className="text-neutral-600 leading-relaxed">
          现在你扮演"骗子"，AI 扮演"普通人"。输入你想说的诱导话术，看看对方有什么反应。
          <strong className="text-danger">所有反馈都是防守视角——不会教你怎么骗人</strong>，只会告诉你"对方为什么没上当"。
        </div>
      </div>

      {/* 示例按钮 */}
      <div className="mb-3 flex flex-wrap gap-2">
        {EXAMPLES.map(ex => (
          <button
            key={ex.label}
            onClick={() => setInput(ex.text)}
            className="rounded-full border border-border bg-card px-3 py-1 text-xs hover:border-primary transition"
          >
            {ex.label}
          </button>
        ))}
      </div>

      {/* 对话区 */}
      <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1">
        {turns.length === 0 && (
          <div className="text-center text-neutral-500 py-8 text-sm">
            选择上面一个示例开始，或者自己写一句诱导话术。
          </div>
        )}
        {turns.map(turn => (
          <div key={turn.id} className="space-y-2">
            {/* 用户（骗子）话术 */}
            <div className="flex justify-end">
              <div className="max-w-[80%] rounded-2xl bg-danger/10 border border-danger/30 rounded-br-sm px-4 py-2 text-sm">
                <div className="text-xs text-danger mb-1">你（骗子）</div>
                {turn.userText}
              </div>
            </div>
            {/* AI（普通人）反应 */}
            <div className="flex justify-start">
              <div className={`max-w-[85%] rounded-2xl rounded-bl-sm px-4 py-2 text-sm ${TIER_STYLE[turn.tier].bg}`}>
                <div className="text-xs text-neutral-500 mb-1 flex items-center gap-2">
                  <span>AI 普通人 · {TIER_STYLE[turn.tier].icon} {TIER_STYLE[turn.tier].label}</span>
                  {turn.assetHit && (
                    <span className="rounded bg-danger/20 text-danger px-1.5 py-0.5 text-[10px] font-medium">
                      资产层命中
                    </span>
                  )}
                </div>
                {turn.aiResponse}
                {/* 防守视角反馈 */}
                <div className="mt-2 pt-2 border-t border-border text-neutral-700 leading-relaxed">
                  {turn.aiSummary}
                </div>
                {turn.signals.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {turn.signals.map(s => (
                      <span key={s} className="rounded-full bg-warning/10 text-warning border border-warning/30 px-2 py-0.5 text-[10px]">
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 输入区 */}
      <div className="border-t border-border pt-3 space-y-2">
        <div className="flex gap-2">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            rows={2}
            disabled={finished}
            placeholder="输入你想试试的诱导话术…"
            className="flex-1 resize-none rounded-lg border border-input bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <button
            onClick={submit}
            disabled={!input.trim() || finished}
            className="shrink-0 rounded-lg bg-primary px-4 font-medium text-primary-foreground disabled:opacity-40 hover:bg-primary-dark transition"
          >
            试试
          </button>
        </div>
        <div className="flex items-center justify-between text-xs text-neutral-500">
          <span>已尝试 {turns.length} 次 · 每次都会看防守视角反馈</span>
          {turns.length > 0 && (
            <button onClick={reset} className="hover:text-primary">
              清空重来
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
