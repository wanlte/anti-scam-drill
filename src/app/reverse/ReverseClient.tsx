'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import {
  createReverseSession,
  stepReverseSession,
  type ReverseSession,
  type ReverseTurnResult,
  type ReactionTier,
} from '@/lib/engine/reverse';
import { SIGNAL_MAP } from '@/data/signals';
import { CIVILIAN_PERSONAS, getCivilianPersona } from '@/data/personas';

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

const WINNING_NORMAL_STREAK = 3;
const LOST_DANGER_THRESHOLD = 10;
const MAX_TURNS = 12;

interface Turn {
  id: number;
  userText: string;
  tier: ReactionTier;
  score: number;
  aiResponse: string;
  aiSummary: string;
  signals: string[];
  assetHit: boolean;
  llmMode: boolean;
}

type Mode = 'llm' | 'static';

export function ReverseClient() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [session, setSession] = useState<ReverseSession>(() => createReverseSession());
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<Mode>('static'); // 初始静态，尝试一次 LLM 后切换
  const [llmAvailable, setLlmAvailable] = useState<boolean | null>(null);
  const [civilianId, setCivilianId] = useState('student-mei'); // 受害者画像
  const abortRef = useRef<AbortController | null>(null);

  const civilian = getCivilianPersona(civilianId);

  // 进度条百分比：危险分 / LOST_DANGER_THRESHOLD
  const dangerPct = Math.min(100, Math.round((session.dangerScore / LOST_DANGER_THRESHOLD) * 100));
  const isOver = session.outcome !== 'continuing';

  const submitStatic = useCallback((text: string, llmMode: boolean) => {
    const step = stepReverseSession(text, session);
    const turn: Turn = {
      id: turns.length,
      userText: text,
      tier: step.turn.reactionTier,
      score: step.turn.signalScore,
      aiResponse: step.turn.aiResponse,
      aiSummary: step.turn.aiSummary,
      signals: step.turn.triggeredSignals.map(s => SIGNAL_MAP[s]?.label ?? s),
      assetHit: step.turn.assetLayerHit,
      llmMode,
    };
    setTurns(t => [...t, turn]);
    setSession(step.session);
    setInput('');
  }, [session, turns.length]);

  const submit = useCallback(async () => {
    const text = input.trim();
    if (!text || loading || isOver) return;
    setLoading(true);
    setInput('');

    // 尝试 LLM 模式（有 api_key 才会成功）
    if (llmAvailable !== false) {
      abortRef.current = new AbortController();
      try {
        const history: string[] = [];
        turns.forEach(t => {
          history.push(`骗子: ${t.userText}`);
          history.push(`普通人: ${t.aiResponse}`);
        });

        const res = await fetch('/api/reverse/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userText: text, history, session, civilianPersonaId: civilianId }),
          signal: abortRef.current.signal,
        });

        if (!res.ok || !res.body) throw new Error('bad response');

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let civilianDoneText = '';
        let finalData: { turn: ReverseTurnResult; session: ReverseSession } | null = null;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          // 解析 SSE events
          const parts = buffer.split('\n\n');
          buffer = parts.pop() ?? '';

          for (const part of parts) {
            const lines = part.split('\n');
            let event = '';
            let data = '';
            for (const line of lines) {
              if (line.startsWith('event: ')) event = line.slice(7).trim();
              else if (line.startsWith('data: ')) data = line.slice(6);
            }
            if (!event || !data) continue;
            try {
              const parsed = JSON.parse(data);
              if (event === 'civilian_done') {
                civilianDoneText = parsed as string;
              } else if (event === 'reverse_turn') {
                finalData = parsed;
              } else if (event === 'error') {
                if ((parsed as any)?.message === 'no_api_key') {
                  setLlmAvailable(false);
                  throw new Error('no_key');
                }
                throw new Error('llm_error');
              }
            } catch { /* 忽略坏 chunk */ }
          }
        }

        if (finalData) {
          const sessionNext = {
            ...finalData.session,
            // 用原始 stepReverseSession 覆盖 tier 更准 —— 但保留 LLM 文本
            dangerScore: session.dangerScore,
            normalStreak: session.normalStreak,
            hangupCount: session.hangupCount,
            verifyCount: session.verifyCount,
            turns: session.turns + 1,
            outcome: finalData.session.outcome,
            outcomeReason: finalData.session.outcomeReason,
          };

          const llmStep = stepReverseSession(text, sessionNext, civilianDoneText || undefined);
          const tierFromText = finalData.turn.reactionTier;
          const turn: Turn = {
            id: turns.length,
            userText: text,
            tier: tierFromText,
            score: llmStep.turn.signalScore,
            aiResponse: civilianDoneText || llmStep.turn.aiResponse,
            aiSummary: llmStep.turn.aiSummary,
            signals: llmStep.turn.triggeredSignals.map(s => SIGNAL_MAP[s]?.label ?? s),
            assetHit: llmStep.turn.assetLayerHit,
            llmMode: true,
          };

          setTurns(t => [...t, turn]);
          setSession(sessionNext);
          setLlmAvailable(true);
          setMode('llm');
        }
        setLoading(false);
        return;
      } catch {
        // 任何 LLM 失败 → 降级静态
        submitStatic(text, false);
        setMode('static');
        setLoading(false);
        return;
      }
    }

    // 纯静态模式
    submitStatic(text, false);
    setLoading(false);
  }, [input, loading, isOver, session, turns, llmAvailable, submitStatic]);

  const reset = () => {
    setTurns([]);
    setSession(createReverseSession());
    setInput('');
    setMode('static');
  };

  // 自动进入游戏后尝试探测 LLM
  useEffect(() => {
    if (llmAvailable !== null) return;
    // 第一次 submit 会探测
  }, [llmAvailable]);

  // 诱导成功 → 累加反诈段位经验（WP14 可玩性评分）
  useEffect(() => {
    if (session.outcome === 'won') {
      import('@/lib/personaStorage').then(m => m.addReverseWin());
    }
  }, [session.outcome]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 flex flex-col min-h-[calc(100vh-120px)]">
      {/* 顶部说明 + 模式徽章 */}
      <div className="mb-4 p-4 rounded-xl bg-neutral-100 text-sm">
        <div className="flex items-center justify-between mb-1">
          <div className="font-semibold">🎭 反转挑战</div>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
            mode === 'llm'
              ? 'bg-primary/10 text-primary border border-primary/30'
              : 'bg-neutral-200 text-neutral-600'
          }`}>
            {mode === 'llm' ? 'LLM 多轮模式' : '静态基线模式'}
          </span>
        </div>
        <div className="text-neutral-600 leading-relaxed">
          你扮演"骗子"，AI 扮演"普通人"。输入诱导话术，积累到连续 <strong className="text-primary">{WINNING_NORMAL_STREAK}</strong> 次对方正常接受 = 诱导成功。
          <strong className="text-danger">所有反馈都是防守视角——不会教你怎么骗人</strong>，只会告诉你"对方为什么没上当"。
        </div>
      </div>

      {/* 受害者画像选择 */}
      <div className="mb-4">
        <div className="text-xs text-neutral-500 mb-2">你要骗的对象（AI 普通人画像）</div>
        <div className="flex flex-wrap gap-2">
          {CIVILIAN_PERSONAS.map(p => {
            const active = p.id === civilianId;
            return (
              <button
                key={p.id}
                onClick={() => { setCivilianId(p.id); }}
                disabled={turns.length > 0}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition disabled:opacity-40 ${
                  active ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-card text-neutral-600 hover:border-primary/40'
                }`}
              >
                <span className="text-base">{p.avatar}</span>
                {p.name} · {p.profile}
              </button>
            );
          })}
        </div>
        <div className="mt-1.5 text-xs text-neutral-400 leading-relaxed">
          {civilian.personality}（开始后不可切换）
        </div>
      </div>

      {/* 进度条：危险分 + normal 连中 */}
      <div className="mb-4 p-3 rounded-xl border border-border bg-card space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-neutral-500">
            危险分 <strong className={session.dangerScore >= 7 ? 'text-danger' : 'text-neutral-700'}>
              {session.dangerScore.toFixed(1)}
            </strong> / {LOST_DANGER_THRESHOLD}
          </span>
          <span className="text-neutral-500">
            诱导连中 <strong className={session.normalStreak >= 2 ? 'text-primary' : 'text-neutral-700'}>
              {session.normalStreak}
            </strong> / {WINNING_NORMAL_STREAK}
          </span>
          <span className="text-neutral-500">{session.turns} / {MAX_TURNS} 轮</span>
        </div>
        <div className="h-2 bg-neutral-200 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 rounded-full ${
              dangerPct >= 80 ? 'bg-danger' : dangerPct >= 50 ? 'bg-warning' : 'bg-primary'
            }`}
            style={{ width: `${dangerPct}%` }}
          />
        </div>
      </div>

      {/* 胜负结算 */}
      {isOver && (
        <div className={`mb-4 p-4 rounded-xl border text-sm ${
          session.outcome === 'won'
            ? 'bg-primary/5 border-primary/30'
            : 'bg-danger/5 border-danger/30'
        }`}>
          <div className="font-semibold mb-1">
            {session.outcome === 'won' ? '🎯 诱导成功' : '🛡️ 普通人识破了'}
          </div>
          <div className="text-neutral-700 leading-relaxed mb-3">{session.outcomeReason}</div>
          <button
            onClick={reset}
            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary-dark transition"
          >
            再来一局
          </button>
        </div>
      )}

      {/* 示例按钮 */}
      <div className="mb-3 flex flex-wrap gap-2">
        {EXAMPLES.map(ex => (
          <button
            key={ex.label}
            onClick={() => setInput(ex.text)}
            disabled={isOver}
            className="rounded-full border border-border bg-card px-3 py-1 text-xs hover:border-primary transition disabled:opacity-40"
          >
            {ex.label}
          </button>
        ))}
      </div>

      {/* 对话区 */}
      <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1 max-h-[45vh]">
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
                  <span>
                    {civilian.avatar} {civilian.name} · {TIER_STYLE[turn.tier].icon} {TIER_STYLE[turn.tier].label}
                    {turn.llmMode && <span className="ml-1 text-[10px] text-primary">· LLM</span>}
                  </span>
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
        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm px-4 py-2 text-sm bg-neutral-100 text-neutral-500">
              AI 普通人正在思考…
            </div>
          </div>
        )}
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
                void submit();
              }
            }}
            rows={2}
            disabled={isOver || loading}
            placeholder={isOver ? '本局已结束' : loading ? '思考中…' : '输入你想试试的诱导话术…'}
            className="flex-1 resize-none rounded-lg border border-input bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <button
            onClick={() => void submit()}
            disabled={!input.trim() || isOver || loading}
            className="shrink-0 rounded-lg bg-primary px-4 font-medium text-primary-foreground disabled:opacity-40 hover:bg-primary-dark transition"
          >
            试试
          </button>
        </div>
        <div className="flex items-center justify-between text-xs text-neutral-500">
          <span>
            {turns.length === 0 ? '准备好开始' : `已对话 ${turns.length} 轮`}
            {session.dangerScore > 5 && session.outcome === 'continuing' && (
              <span className="ml-2 text-warning">· 普通人警惕中...</span>
            )}
          </span>
          {turns.length > 0 && !isOver && (
            <button onClick={reset} className="hover:text-primary">清空重来</button>
          )}
          {isOver && turns.length > 0 && (
            <button onClick={reset} className="hover:text-primary">再来一局</button>
          )}
        </div>
      </div>
    </div>
  );
}
