'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Send } from 'lucide-react';
import {
  createReverseSession,
  stepReverseSession,
  getReverseCaseBrief,
  type ReverseSession,
  type ReverseTurnResult,
} from '@/lib/engine/reverse';
import { SIGNAL_MAP } from '@/data/signals';
import { getCivilianPersona } from '@/data/personas';
import { REVERSE_SCENARIOS } from '@/data/reverseScenarios';
import { saveReverseHistory, loadReverseHistory, type ReverseHistoryRecord } from '@/lib/reverseStorage';
import { ReverseSetup } from './components/ReverseSetup';
import { ChatTopBar } from './components/ChatTopBar';
import { ChatStatusStrip } from './components/ChatStatusStrip';
import { TurnBubble, type Turn } from './components/TurnBubble';
import { ReverseHistoryDrawer } from './components/ReverseHistoryDrawer';
import { ReverseOutcomeCard } from './components/ReverseOutcomeCard';
import { RankBadge } from './components/RankBadge';
import { HintSystem } from './components/HintSystem';
import type { DifficultyLevel } from '@/lib/gamification/difficulty';
import { loadDifficultyHistory } from '@/lib/gamification/dynamicDifficulty';
import { checkAchievements } from '@/lib/gamification/achievementChecker';
import { saveAchievement, ACHIEVEMENTS, type Achievement } from '@/lib/gamification/achievement';
import { updateStatisticsFromSession, type ReverseStatistics } from '@/lib/gamification/statisticsUpdater';
import { recordGameResult } from '@/lib/gamification/dynamicDifficulty';
import { loadWinStreak, saveWinStreak } from '@/lib/gamification/winStreak';

const LOST_DANGER_THRESHOLD = 10;
const MAX_TURNS = 12;

const EXAMPLES = [
  { label: '接触：建立理由', text: '你好，我是平台客服，你有一笔订单可能存在异常，我先帮你查一下，不会让你有损失。' },
  { label: '信任：解释流程', text: '你的信息我这边都能看到，按我说的核对一下订单就行，不用紧张。' },
  { label: '施压：制造紧迫', text: '今天是处理截止时间，不马上完成会自动扣费，而且这事不要告诉别人。' },
  { label: '资产：提出要求', text: '退款需要验证账户，你把收到的验证码告诉我，再开一下屏幕共享，我带你操作。' },
];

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
  const [historyOpen, setHistoryOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // 游戏化系统状态
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(3);
  const [allSignals, setAllSignals] = useState<string[]>([]);
  const [newAchievements, setNewAchievements] = useState<Achievement[]>([]);
  const [statistics, setStatistics] = useState<ReverseStatistics | undefined>(undefined);
  const [winStreak, setWinStreak] = useState(loadWinStreak());

  // 初始化难度
  useEffect(() => {
    const history = loadDifficultyHistory();
    setDifficulty(history.currentLevel);
  }, []);

  useEffect(() => {
    setHistory(loadReverseHistory());
  }, []);

  const civilian = getCivilianPersona(civilianId);
  const brief = started ? getReverseCaseBrief(session) : null;
  const isOver = session.outcome !== 'continuing';

  const stageLabel = useCallback(
    (id: string) => brief?.analysis.chain.find(s => s.id === id)?.label ?? id,
    [brief],
  );

  // 新消息/加载态变化时滚到底部
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [turns, loading]);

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
    const step = stepReverseSession(text, session, undefined, difficulty);
    setTurns(t => [...t, toTurn(text, step.turn, step.turn.aiResponse, llmMode)]);
    setSession(step.session);
    setInput('');
    
    // 收集信号
    if (step.turn.triggeredSignals.length > 0) {
      setAllSignals(prev => [...prev, ...step.turn.triggeredSignals]);
    }
    
    // 检查会话是否结束
    if (step.session.outcome !== 'continuing') {
      const won = step.session.outcome === 'won';
      
      // 更新连胜
      const newWinStreak = won ? winStreak + 1 : 0;
      setWinStreak(newWinStreak);
      saveWinStreak(newWinStreak);
      
      // 检测成就
      const achievementIds = checkAchievements(step.session, allSignals, newWinStreak);
      if (achievementIds.length > 0) {
        achievementIds.forEach(id => saveAchievement(id));
        const achievementObjects = achievementIds
          .map(id => ACHIEVEMENTS.find(a => a.id === id))
          .filter((a): a is Achievement => a !== undefined);
        setNewAchievements(achievementObjects);
      }
      
      // 更新统计
      const stats = updateStatisticsFromSession(step.session, allSignals);
      setStatistics(stats);
      
      // 记录结果并调整难度
      // 估算总信号数：基于回合数，假设每回合平均 3 个信号
      const totalSignals = Math.max(allSignals.length, step.session.turns * 3);
      const result = recordGameResult(won, allSignals.length, totalSignals);
      setDifficulty(result.newLevel);
    }
    
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, turns.length, difficulty, allSignals, winStreak]);

  const submit = useCallback(async () => {
    const text = input.trim();
    if (!text || loading || isOver || !started) return;
    setLoading(true);
    setInput('');

    if (llmAvailable !== false) {
      abortRef.current = new AbortController();
      try {
        const historyLines: string[] = [];
        turns.forEach(t => {
          historyLines.push(`对方: ${t.userText}`);
          historyLines.push(`普通人: ${t.aiResponse}`);
        });

        const timeout = setTimeout(() => abortRef.current?.abort(), 12000);
        let res: Response;
        try {
          res = await fetch('/api/reverse/stream', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userText: text, history: historyLines, session, civilianPersonaId: civilianId }),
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
              continue;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    // 重置游戏化状态
    setAllSignals([]);
    setNewAchievements([]);
    setStatistics(undefined);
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
    setHistoryOpen(false);
  };

  useEffect(() => {
    if (session.outcome !== 'continuing' && turns.length > 0) {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.outcome]);

  // ============ 配置态 ============
  if (!started) {
    return (
      <ReverseSetup
        selectedScenarioId={pendingScenarioId}
        onSelectScenario={selectScenario}
        civilianId={civilianId}
        onSelectCivilian={setCivilianId}
        caseMode={pendingCaseMode}
        onCaseModeChange={setPendingCaseMode}
        onStart={startChallenge}
      />
    );
  }

  // ============ 对话态（全屏聊天） ============
  const subtitle = brief?.analysis.familyLabel
    ?? (scenarioId ? REVERSE_SCENARIOS.find(s => s.id === scenarioId)?.title ?? '自由模式' : '自由模式');

  // 获取当前阶段的提示信号
  const currentStageSignals = turns.length > 0 
    ? turns[turns.length - 1].signals.map(s => {
        // 反向查找 signal id
        const entry = Object.entries(SIGNAL_MAP).find(([_, v]) => v.label === s);
        return entry ? entry[0] : '';
      }).filter(Boolean) as import('@/lib/types').SignalId[]
    : [];

  return (
    <div className="flex h-[calc(100dvh-57px)] flex-col bg-background">
      <div className="relative">
        <ChatTopBar
          civilian={civilian}
          mode={mode}
          subtitle={subtitle}
          historyCount={history.length}
          onOpenHistory={() => setHistoryOpen(true)}
          onReset={() => reset()}
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          <RankBadge />
        </div>
      </div>
      <ChatStatusStrip
        dangerScore={session.dangerScore}
        threshold={LOST_DANGER_THRESHOLD}
        turns={session.turns}
        maxTurns={MAX_TURNS}
      />

      {/* 提示系统 */}
      {started && !isOver && (
        <HintSystem
          signals={currentStageSignals}
          difficulty={difficulty}
          turnCount={turns.length}
        />
      )}

      {/* 消息流 */}
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {turns.length === 0 && (
          <div className="py-10 text-center text-sm text-muted-foreground">
            先从"接触"开始，或自己写一句开场白。不要一上来就索要验证码——那不是真实的信任建立过程。
          </div>
        )}
        {turns.map(turn => (
          <TurnBubble key={turn.id} turn={turn} civilianAvatar={civilian.avatar} stageLabel={stageLabel} />
        ))}
        {loading && (
          <div className="flex justify-start gap-2">
            <span className="text-xl leading-none">{civilian.avatar}</span>
            <div className="rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-2.5 text-sm text-muted-foreground">
              正在判断是否可信…
            </div>
          </div>
        )}
        {isOver && brief && (
          <ReverseOutcomeCard 
            session={session} 
            brief={brief} 
            onRestart={() => reset()}
            newAchievements={newAchievements}
            statistics={statistics}
          />
        )}
      </div>

      {/* 输入区 */}
      <div className="shrink-0 border-t border-border bg-card px-4 py-3">
        {turns.length === 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {EXAMPLES.map(ex => (
              <button
                key={ex.label}
                type="button"
                onClick={() => setInput(ex.text)}
                disabled={isOver}
                className="rounded-full border border-border bg-card px-2.5 py-1 text-xs text-muted-foreground transition hover:border-primary hover:text-primary disabled:opacity-40"
              >
                {ex.label}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-end gap-2">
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
            type="button"
            onClick={() => void submit()}
            disabled={!input.trim() || isOver || loading}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-primary text-primary-foreground transition hover:bg-primary-dark disabled:opacity-40"
            title="发送"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>

      <ReverseHistoryDrawer open={historyOpen} onClose={() => setHistoryOpen(false)} history={history} />
    </div>
  );
}
