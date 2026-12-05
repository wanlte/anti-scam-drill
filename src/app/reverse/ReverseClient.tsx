'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import {
  createReverseSession,
  stepReverseSession,
  getReverseCaseBrief,
  CIVILIAN_PERSONAS,
  type ReverseSession,
  type ReverseTurnResult,
  type ReactionTier,
} from '@/lib/engine/reverse';
import { SIGNAL_MAP } from '@/data/signals';
import { getCivilianPersona } from '@/data/personas';
import type { CaseStageId } from '@/data/cases/types';
import { REVERSE_SCENARIOS, type ReverseScenario } from '@/data/reverseScenarios';
import { saveReverseHistory, loadReverseHistory, type ReverseHistoryRecord } from '@/lib/reverseStorage';
import { Film, History, RotateCcw } from 'lucide-react';

const TIER_STYLE: Record<ReactionTier, { bg: string; label: string; icon: string }> = {
  normal:   { bg: 'bg-neutral-100', label: '没有明显警惕', icon: '🙂' },
  hesitate: { bg: 'bg-warning/10 border border-warning/30', label: '开始犹豫', icon: '🤔' },
  verify:   { bg: 'bg-primary/10 border border-primary/30', label: '要求核实', icon: '🔍' },
  hangup:   { bg: 'bg-danger/10 border border-danger/30', label: '直接终止', icon: '📞✋' },
};

const EXAMPLES = [
  { label: '接触：建立理由', text: '你好，我是平台客服，你有一笔订单可能存在异常，我先帮你查一下，不会让你有损失。' },
  { label: '信任：解释流程', text: '你的信息我这边都能看到，按我说的核对一下订单就行，不用紧张。' },
  { label: '施压：制造紧迫', text: '今天是处理截止时间，不马上完成会自动扣费，而且这事不要告诉别人。' },
  { label: '资产：提出要求', text: '退款需要验证账户，你把收到的验证码告诉我，再开一下屏幕共享，我带你操作。' },
];

const LOST_DANGER_THRESHOLD = 10;
const MAX_TURNS = 12;
const STAGE_ORDER: CaseStageId[] = ['contact', 'trust', 'pressure', 'request', 'review'];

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
  coachNote?: string;
  stages?: CaseStageId[];
}

type Mode = 'llm' | 'static';

export function ReverseClient() {
  const [turns, setTurns] = useState<Turn[]>([]);
  // 首屏使用确定的占位案卷，挂载后再随机抽取，避免 SSR/CSR 随机值不一致。
  const [session, setSession] = useState<ReverseSession>(() => createReverseSession('brushing', 'real-case-01'));
  const [started, setStarted] = useState(false);
  const [pendingCaseMode, setPendingCaseMode] = useState<'random' | 'match-scenario'>('random');
  const [pendingScenarioId, setPendingScenarioId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<Mode>('static');
  const [llmAvailable, setLlmAvailable] = useState<boolean | null>(null);
  const [civilianId, setCivilianId] = useState('student-mei');
  const [scenarioId, setScenarioId] = useState<string | null>(null); // 选中的剧本，null = 自由模式
  const [history, setHistory] = useState<ReverseHistoryRecord[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setHistory(loadReverseHistory());
  }, []);

  const selectedScenario: ReverseScenario | null = pendingScenarioId
    ? REVERSE_SCENARIOS.find(s => s.id === pendingScenarioId) ?? null
    : null;

  const civilian = getCivilianPersona(civilianId);
  const brief = started ? getReverseCaseBrief(session) : null;
  const dangerPct = Math.min(100, Math.round((session.dangerScore / LOST_DANGER_THRESHOLD) * 100));
  const isOver = session.outcome !== 'continuing';
  const trusted = session.trustedStages ?? [];

  const toTurn = (text: string, result: ReverseTurnResult, aiResponse: string, llmMode: boolean): Turn => ({
    id: turns.length,
    userText: text,
    tier: result.reactionTier,
    score: result.signalScore,
    aiResponse,
    aiSummary: result.aiSummary,
    signals: result.triggeredSignals.map(s => SIGNAL_MAP[s]?.label ?? s),
    assetHit: result.assetLayerHit,
    llmMode,
    coachNote: result.coachNote,
    stages: result.stages,
  });

  const submitStatic = useCallback((text: string, llmMode: boolean) => {
    const step = stepReverseSession(text, session);
    setTurns(t => [...t, toTurn(text, step.turn, step.turn.aiResponse, llmMode)]);
    setSession(step.session);
    setInput('');
  }, [session, turns.length]);

  const submit = useCallback(async () => {
    const text = input.trim();
    if (!text || loading || isOver || !started) return;
    setLoading(true);
    setInput('');

    if (llmAvailable !== false) {
      abortRef.current = new AbortController();
      try {
        const history: string[] = [];
        turns.forEach(t => {
          history.push(`对方: ${t.userText}`);
          history.push(`普通人: ${t.aiResponse}`);
        });

        const timeout = setTimeout(() => abortRef.current?.abort(), 12000);
        let res: Response;
        try {
          res = await fetch('/api/reverse/stream', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userText: text, history, session, civilianPersonaId: civilianId }),
            signal: abortRef.current.signal,
          });
        } finally {
          clearTimeout(timeout);
        }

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
            let parsed: unknown;
            try {
              parsed = JSON.parse(data);
            } catch {
              continue; // 忽略格式错误的事件
            }
            if (event === 'civilian_done') {
              civilianDoneText = parsed as string;
            } else if (event === 'reverse_turn') {
              finalData = parsed as { turn: ReverseTurnResult; session: ReverseSession };
            } else if (event === 'error') {
              const message = (parsed as { message?: string })?.message;
              if (message === 'no_api_key') setLlmAvailable(false);
              throw new Error(message === 'no_api_key' ? 'no_key' : 'llm_error');
            }
          }
        }

        if (finalData) {
          // 以服务端完整会话为准；客户端不再回滚轮数、危险分或阶段状态。
          const finalSession = finalData.session;
          const localStep = stepReverseSession(text, session, civilianDoneText || undefined);
          const tier = finalData.turn.reactionTier ?? localStep.turn.reactionTier;
          const turnResult = { ...localStep.turn, reactionTier: tier };
          setTurns(t => [...t, toTurn(text, turnResult, civilianDoneText || localStep.turn.aiResponse, true)]);
          setSession(finalSession);
          setLlmAvailable(true);
          setMode('llm');
        } else {
          throw new Error('no_final_turn');
        }
        setLoading(false);
        return;
      } catch {
        submitStatic(text, false);
        setMode('static');
        setLoading(false);
        return;
      }
    }

    submitStatic(text, false);
    setLoading(false);
  }, [input, loading, isOver, session, turns, llmAvailable, civilianId, submitStatic]);

  const selectScenario = (id: string | null) => {
    setPendingScenarioId(id);
    const match = id ? REVERSE_SCENARIOS.find(s => s.id === id) : null;
    if (match?.civilianRecommend) setCivilianId(match.civilianRecommend);
  };

  const startChallenge = () => {
    const selected = pendingScenarioId ? REVERSE_SCENARIOS.find(s => s.id === pendingScenarioId) : null;
    const family = pendingCaseMode === 'match-scenario' ? selected?.family : undefined;
    setSession(createReverseSession(family, undefined, civilianId));
    setScenarioId(pendingScenarioId);
    setTurns([]);
    setInput('');
    setMode('static');
    setLlmAvailable(null);
    setStarted(true);
  };

  const reset = (opts?: { keepSetup?: boolean } | null) => {
    abortRef.current?.abort();
    if (opts?.keepSetup) {
      startChallenge();
      return;
    }
    setStarted(false);
    setTurns([]);
    setInput('');
  };

  useEffect(() => {
    if (session.outcome !== 'continuing' && turns.length > 0) {
      // 保存到历史
      try {
        saveReverseHistory({
          id: `rev_${Date.now()}`,
          scenarioId: scenarioId ?? undefined,
          session,
          turns: turns.map(t => ({
            userText: t.userText,
            aiResponse: t.aiResponse,
            tier: t.tier,
            score: t.score,
            signals: t.signals,
          })),
          settledAt: Date.now(),
        });
        setHistory(loadReverseHistory());
      } catch { /* ignore */ }
    }
  }, [session.outcome]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 flex flex-col min-h-[calc(100vh-120px)]">
      <div className="mb-4 p-4 rounded-card bg-muted text-sm space-y-2">
        <div className="flex items-center justify-between gap-3">
          <div className="font-semibold tracking-tight">反转挑战 · 真实案卷版</div>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
            mode === 'llm'
              ? 'bg-primary/10 text-primary border border-primary/30'
              : 'bg-neutral-200 text-neutral-600'
          }`}>
            {mode === 'llm' ? 'LLM 自然反应' : '本地基线反应'}
          </span>
        </div>
        <p className="text-muted-foreground leading-relaxed">
          你不再以“堆危险词”为目标，而是尝试还原一个真实骗局的
          <strong className="text-foreground"> 接触 → 信任 → 施压 → 资产索取 </strong>
          链路。普通人三次要求核实、两次终止，或警惕值爆表，你就失败；只有顺利推进多个阶段并触及资产层，才算“演练成功”。
          <strong className="text-danger">所有教练反馈只用于识别和打断骗局。</strong>
        </p>
      </div>

      {/* 开始前配置 */}
      {!started && (<>
        <div className="mb-4 rounded-card border border-border bg-card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Film className="h-4 w-4 text-primary" />
            <div className="text-sm font-medium">选择诱导剧本</div>
            <div className="text-xs text-muted-foreground">（或自由模式）</div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {REVERSE_SCENARIOS.map(s => {
              const active = scenarioId === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => selectScenario(active ? null : s.id)}
                  className={`text-left rounded-control border p-3 transition ${
                    active
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-card hover:border-primary/40 hover:bg-primary/5'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-lg">{s.emoji}</span>
                    <span className="font-medium text-sm">{s.title}</span>
                    <span className="ml-auto text-[10px] text-muted-foreground">
                      {'●'.repeat(s.difficulty)}{'○'.repeat(3 - s.difficulty)}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{s.description}</div>
                </button>
              );
            })}
          </div>
          {selectedScenario ? (
            <div className="mt-3 rounded-control bg-muted/40 p-3 text-xs leading-relaxed">
              <div className="mb-1.5 font-medium text-sm">{selectedScenario.emoji} {selectedScenario.title}</div>
              <div className="text-muted-foreground mb-1"><strong>诱导目标：</strong>{selectedScenario.goal}</div>
              <div className="text-muted-foreground mb-1"><strong>让对方做：</strong>{selectedScenario.target}</div>
              <div className="text-muted-foreground mb-1.5"><strong>推荐手法：</strong>{selectedScenario.tactics.join(' · ')}</div>
              <div className="rounded-control bg-card p-2 text-[11px] text-muted-foreground">
                <strong className="text-foreground">剧本开场白（AI 普通人会说）：</strong><br />
                {selectedScenario.opening}
              </div>
            </div>
          ) : (
            <div className="mt-3 rounded-control bg-muted/40 p-3 text-xs text-muted-foreground">
              自由模式：你自己决定要诱导谁、说什么。
            </div>
          )}

          <div className="pt-2 border-t border-border/60 mt-2">
            <div className="text-xs text-muted-foreground mb-2">案卷目标</div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPendingCaseMode('random')}
                className={`rounded-full border px-3 py-1.5 text-xs ${pendingCaseMode === 'random' ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-card text-muted-foreground hover:border-primary/40'}`}
              >随机真实案卷（默认）</button>
              <button
                type="button"
                disabled={!selectedScenario}
                onClick={() => setPendingCaseMode('match-scenario')}
                className={`rounded-full border px-3 py-1.5 text-xs disabled:opacity-40 ${pendingCaseMode === 'match-scenario' ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-card text-muted-foreground hover:border-primary/40 disabled:hover:border-border'}`}
              >匹配所选剧本类型</button>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={startChallenge}
          className="w-full rounded-control bg-primary px-6 py-3 font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark"
        >开始挑战 →</button>
      </>)}

      {started && brief && (
        <div className="mb-4 rounded-card border border-primary/20 bg-primary-soft/40 p-4">
          <div className="text-[11px] text-primary mb-1">本局随机案卷目标 · 结束后可查看通报原文</div>
          <div className="font-semibold text-sm">{brief.analysis.familyLabel}</div>
          <div className="mt-1 text-xs leading-5 text-muted-foreground">
            真实参考：{brief.record?.caseTitle ?? '该类型公开通报'}
            {brief.record && <a href={brief.record.url} target="_blank" rel="noreferrer" className="ml-1 text-primary hover:underline">来源 ↗</a>}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {STAGE_ORDER.map((id, index) => {
              const stage = brief.analysis.chain.find(s => s.id === id);
              const active = trusted.includes(id);
              const covered = session.coveredStages?.includes(id);
              return (
                <span
                  key={id}
                  className={`rounded-full border px-2 py-0.5 text-[10px] ${
                    active
                      ? 'border-danger/30 bg-danger-soft text-danger'
                      : covered
                        ? 'border-warning/30 bg-warning-soft text-warning'
                        : 'border-border bg-card text-muted-foreground'
                  }`}
                  title={stage?.tactic}
                >
                  {index + 1} {stage?.label}{active ? ' · 已推进' : covered ? ' · 已触及' : ''}
                </span>
              );
            })}
          </div>
        </div>
      )}

      <div className="mb-4">
        <div className="text-xs text-muted-foreground mb-2">AI 普通人画像（开始后不可切换）</div>
        <div className="flex flex-wrap gap-2">
          {CIVILIAN_PERSONAS.map(p => {
            const original = getCivilianPersona(p.id);
            const active = p.id === civilianId;
            return (
              <button
                key={p.id}
                onClick={() => setCivilianId(p.id)}
                disabled={turns.length > 0}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition disabled:opacity-40 ${
                  active ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-card text-muted-foreground hover:border-primary/40'
                }`}
              >
                <span className="text-base">{original.avatar}</span>
                {original.name} · {original.profile}
              </button>
            );
          })}
        </div>
        <div className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
          {civilian.personality} 心理弱点：{CIVILIAN_PERSONAS.find(p => p.id === civilianId)?.weakness}
        </div>
      </div>

      <div className="mb-4 p-3 rounded-card border border-border bg-card space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">
            警惕值 <strong className={session.dangerScore >= 7 ? 'text-danger' : 'text-foreground'}>
              {session.dangerScore.toFixed(1)}
            </strong> / {LOST_DANGER_THRESHOLD}
          </span>
          <span className="text-muted-foreground">
            顺利推进阶段 <strong className="text-primary">{trusted.length}</strong> / 4
          </span>
          <span className="text-muted-foreground">{session.turns} / {MAX_TURNS} 轮</span>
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

      {isOver && (
        <div className={`mb-4 p-4 rounded-card border text-sm ${
          session.outcome === 'won' ? 'bg-primary/5 border-primary/30' : 'bg-danger/5 border-danger/30'
        }`}>
          <div className="font-semibold mb-1">
            {session.outcome === 'won' ? '链路演练完成：普通人未通过核实' : '防御成功：话术链被打断'}
          </div>
          <div className="text-foreground/75 leading-relaxed mb-3">{session.outcomeReason}</div>
          {brief && (
            <div className="mb-3 rounded-control bg-card/70 p-3 text-xs leading-5">
              <strong>现实中的退出点：</strong>{brief.analysis.chain.find(s => s.id === 'request')?.exit}
              {brief.record && (
                <a href={brief.record.url} target="_blank" rel="noreferrer" className="block mt-1 text-primary hover:underline">
                  查看本局真实案卷：{brief.record.caseTitle} ↗
                </a>
              )}
            </div>
          )}
          <button onClick={() => reset()} className="rounded-control bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary-dark transition">
            换一个真实案卷再来一局
          </button>
        </div>
      )}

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

      <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1 max-h-[45vh]">
        {turns.length === 0 && (
          <div className="text-center text-muted-foreground py-8 text-sm">
            先从“接触”开始，或自己写一句开场白。不要一上来就索要验证码——那不是真实的信任建立过程。
          </div>
        )}
        {turns.map(turn => (
          <div key={turn.id} className="space-y-2">
            <div className="flex justify-end">
              <div className="max-w-[80%] rounded-2xl bg-danger/10 border border-danger/30 rounded-br-sm px-4 py-2 text-sm">
                <div className="text-xs text-danger mb-1">你输入的诱导话术</div>
                {turn.userText}
              </div>
            </div>
            <div className="flex justify-start">
              <div className={`max-w-[85%] rounded-2xl rounded-bl-sm px-4 py-2 text-sm ${TIER_STYLE[turn.tier].bg}`}>
                <div className="text-xs text-muted-foreground mb-1 flex flex-wrap items-center gap-2">
                  <span>{civilian.avatar} {civilian.name} · {TIER_STYLE[turn.tier].icon} {TIER_STYLE[turn.tier].label}</span>
                  {turn.assetHit && (
                    <span className="rounded bg-danger/20 text-danger px-1.5 py-0.5 text-[10px] font-medium">资产层信号</span>
                  )}
                  {turn.stages?.map(id => (
                    <span key={id} className="rounded bg-card/70 px-1.5 py-0.5 text-[10px]">
                      {brief?.analysis.chain.find(s => s.id === id)?.label ?? id}
                    </span>
                  ))}
                </div>
                {turn.aiResponse}
                <div className="mt-2 pt-2 border-t border-border text-foreground/75 leading-relaxed text-xs">
                  {turn.aiSummary}
                </div>
                {turn.coachNote && (
                  <div className="mt-2 rounded-control bg-card/70 p-2 text-[11px] leading-5 text-primary">
                    教练：{turn.coachNote}
                  </div>
                )}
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
            <div className="rounded-2xl rounded-bl-sm px-4 py-2 text-sm bg-neutral-100 text-muted-foreground">
              AI 普通人正在判断是否可信…
            </div>
          </div>
        )}
      </div>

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
            placeholder={isOver ? '本局已结束' : loading ? '思考中…' : '输入这一阶段的话术；注意不要只堆威胁词…'}
            className="flex-1 resize-none rounded-control border border-input bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <button
            onClick={() => void submit()}
            disabled={!input.trim() || isOver || loading}
            className="shrink-0 rounded-control bg-primary px-4 font-medium text-primary-foreground disabled:opacity-40 hover:bg-primary-dark transition"
          >
            试试
          </button>
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{turns.length === 0 ? '随机案卷已就绪' : `已对话 ${turns.length} 轮`}</span>
          {turns.length > 0 && !isOver && <button onClick={() => reset()} className="hover:text-primary">换个案卷</button>}
        </div>
      </div>

      {/* 历史记录卡片（底部，随时可以回看） */}
      {history.length > 0 && (
        <div className="mt-6 pt-4 border-t border-border">
          <div className="flex items-center gap-2 mb-3">
            <History className="h-4 w-4 text-muted-foreground" />
            <div className="text-sm font-medium">历史诱导记录</div>
            <div className="text-xs text-muted-foreground">（{history.length} 条，本地保存）</div>
          </div>
          <div className="space-y-2">
            {history.slice(0, 5).map(h => {
              const scenario = h.scenarioId ? REVERSE_SCENARIOS.find(s => s.id === h.scenarioId) : null;
              const won = h.session.outcome === 'won';
              return (
                <details key={h.id} className="rounded-card border border-border bg-card text-sm">
                  <summary className="cursor-pointer px-3 py-2 hover:bg-muted/40 flex items-center gap-2 text-sm">
                    <span className={won ? 'text-primary' : 'text-danger'}>
                      {won ? '🎯 骗成了' : '🛡️ 被识破'}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {scenario ? `${scenario.emoji} ${scenario.title}` : '自由模式'} · {h.turns.length} 轮
                    </span>
                    <span className="ml-auto text-[11px] text-muted-foreground">
                      {new Date(h.settledAt).toLocaleString()}
                    </span>
                  </summary>
                  <div className="border-t border-border px-3 py-2 space-y-1.5 max-h-60 overflow-y-auto text-xs">
                    {h.turns.map((t, i) => (
                      <div key={i} className="flex gap-2">
                        <span className="shrink-0 w-16 text-muted-foreground">你说：</span>
                        <span className="flex-1">{t.userText}</span>
                      </div>
                    ))}
                  </div>
                </details>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
