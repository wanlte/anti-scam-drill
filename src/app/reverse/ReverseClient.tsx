'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { useMountState } from '@/lib/hooks/useMountState';
import { Send } from 'lucide-react';
import {
  createReverseSession,
  stepReverseSession,
  getReverseCaseBrief,
  endReverseSessionEarly,
  CIVILIAN_PERSONAS,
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
import { HintSystem } from './components/HintSystem';
import type { DifficultyLevel } from '@/lib/gamification/difficulty';
import { loadDifficultyHistory } from '@/lib/gamification/dynamicDifficulty';
import { checkAchievements } from '@/lib/gamification/achievementChecker';
import { saveAchievement, ACHIEVEMENTS, type Achievement } from '@/lib/gamification/achievement';
import { updateStatisticsFromSession, type ReverseStatistics } from '@/lib/gamification/statisticsUpdater';
import { recordGameResult } from '@/lib/gamification/dynamicDifficulty';
import { loadWinStreak, saveWinStreak } from '@/lib/gamification/winStreak';
import { RANDOM_SENTINEL, pickRandomCivilianId } from '@/lib/randomPick';
import { loadCustomCivilians } from '@/lib/personaStorage';
import { isLLMEnabled } from '@/lib/llm/client';
import { isConfigured, loadConfig } from '@/lib/settingsStorage';
import { Button } from '@/components/ui/button';
import { SessionProfileOverlay } from '@/components/profile/session-profile-overlay';
import { PhoneFrame } from '@/components/phone/PhoneFrame';
import { PhoneStage } from '@/components/phone/PhoneChat';
import { PhoneStyleSheet } from '@/components/phone/PhoneStyle';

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
  const [llmAvailable, setLlmAvailable] = useMountState<boolean | null>(
    () => isLLMEnabled() || isConfigured(loadConfig()),
    null,
  );
  const [civilianId, setCivilianId] = useState('student-mei');
  // 用户手动选过画像（含「随机」）后，剧本推荐不再覆盖其选择
  const [civilianExplicit, setCivilianExplicit] = useState(false);
  // 雷达抽定 / 自定义画像：内置 + 用户自定义；开战时用抽定值，不再二次随机。
  const [drawnCivilianId, setDrawnCivilianId] = useState<string | null>(null);
  const [customCivilians] = useMountState(loadCustomCivilians, [] as ReturnType<typeof loadCustomCivilians>);
  const [scenarioId, setScenarioId] = useState<string | null>(null); // 选中的剧本，null = 自由模式
  const [history, setHistory] = useMountState<ReverseHistoryRecord[]>(loadReverseHistory, []);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // 游戏化系统状态
  const [difficulty, setDifficulty] = useMountState<DifficultyLevel>(
    () => loadDifficultyHistory().currentLevel,
    3,
  );
  const [allSignals, setAllSignals] = useState<string[]>([]);
  const [newAchievements, setNewAchievements] = useState<Achievement[]>([]);
  const [statistics, setStatistics] = useState<ReverseStatistics | undefined>(undefined);
  const [winStreak, setWinStreak] = useState(loadWinStreak());

  const civilian = getCivilianPersona(civilianId, customCivilians);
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

  /**
   * 统一的会话结束结算：成就检测、统计更新、连胜与动态难度调整。
   * 静态引擎路径与 LLM 路径都必须走这里，否则 LLM 可用时游戏化系统会完全不生效。
   * @param endedSession 已结束的会话
   * @param detectedSignals 本局累计检测到的信号（应包含最后一回合的新信号）
   */
  const handleSessionEnd = useCallback((endedSession: ReverseSession, detectedSignals: string[]) => {
    const won = endedSession.outcome === 'won';

    // 更新连胜
    const newWinStreak = won ? winStreak + 1 : 0;
    setWinStreak(newWinStreak);
    saveWinStreak(newWinStreak);

    // 检测成就
    const achievementIds = checkAchievements(endedSession, detectedSignals, newWinStreak);
    if (achievementIds.length > 0) {
      achievementIds.forEach(id => saveAchievement(id));
      const achievementObjects = achievementIds
        .map(id => ACHIEVEMENTS.find(a => a.id === id))
        .filter((a): a is Achievement => a !== undefined);
      setNewAchievements(achievementObjects);
    }

    // 更新统计
    const stats = updateStatisticsFromSession(endedSession, detectedSignals);
    setStatistics(stats);

    // 记录结果并调整难度。检测数与总数都取实际信号数，accuracy 仅作表现指标，
    // 动态难度主要由胜负与连胜驱动。
    const result = recordGameResult(won, detectedSignals.length, detectedSignals.length);
    setDifficulty(result.newLevel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [winStreak]);

  const submitStatic = useCallback((text: string, llmMode: boolean) => {
    const step = stepReverseSession(text, session, undefined, difficulty);
    setTurns(t => [...t, toTurn(text, step.turn, step.turn.aiResponse, llmMode)]);
    setSession(step.session);
    setInput('');

    // 收集信号：必须用拼接后的新数组，setState 是异步的，闭包中的 allSignals 不含本回合信号
    const updatedSignals = step.turn.triggeredSignals.length > 0
      ? [...allSignals, ...step.turn.triggeredSignals]
      : allSignals;
    setAllSignals(updatedSignals);

    // 检查会话是否结束
    if (step.session.outcome !== 'continuing') {
      handleSessionEnd(step.session, updatedSignals);
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, turns.length, difficulty, allSignals, handleSessionEnd]);

  const submit = useCallback(async () => {
    const text = input.trim();
    if (!text || loading || isOver || !started) return;
    setLoading(true);
    setInput('');

    if (llmAvailable === true) {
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
          const cfg = loadConfig();
          const headers: Record<string, string> = { 'Content-Type': 'application/json' };
          if (isConfigured(cfg)) {
            headers['x-client-api-key'] = cfg.apiKey;
            headers['x-client-base-url'] = cfg.baseUrl;
            headers['x-client-model'] = cfg.model;
          }
          res = await fetch('/api/reverse/stream', {
            method: 'POST',
            headers,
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
          const localStep = stepReverseSession(text, session, civilianDoneText || undefined, difficulty);
          const tier = finalData.turn.reactionTier ?? localStep.turn.reactionTier;
          const turnResult = { ...localStep.turn, reactionTier: tier };
          setTurns(t => [...t, toTurn(text, turnResult, civilianDoneText || localStep.turn.aiResponse, true)]);
          setSession(finalSession);
          setLlmAvailable(true);
          setMode('llm');

          // LLM 路径同样需要接入游戏化：收集信号并在会话结束时结算
          const updatedSignals = localStep.turn.triggeredSignals.length > 0
            ? [...allSignals, ...localStep.turn.triggeredSignals]
            : allSignals;
          setAllSignals(updatedSignals);
          if (finalSession.outcome !== 'continuing') {
            handleSessionEnd(finalSession, updatedSignals);
          }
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
  }, [input, loading, isOver, session, turns, llmAvailable, civilianId, submitStatic, allSignals, difficulty, handleSessionEnd]);

  /**
   * 主动结束本局：久攻不下时提前收手，按未达标结算。
   * 与 reset()（放弃并最终回配置页）不同——这里要留下结果卡、存历史、计入战绩。
   */
  const endEarly = useCallback(() => {
    if (!started || isOver || turns.length === 0 || loading) return;
    abortRef.current?.abort();
    const ended = endReverseSessionEarly(session);
    setSession(ended);
    handleSessionEnd(ended, allSignals);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, isOver, turns.length, loading, session, allSignals, handleSessionEnd]);

  const selectScenario = (id: string | null) => {
    setPendingScenarioId(id);
    const match = id ? REVERSE_SCENARIOS.find(s => s.id === id) : null;
    if (match?.civilianRecommend && !civilianExplicit && civilianId !== RANDOM_SENTINEL) {
      setCivilianId(match.civilianRecommend);
      setDrawnCivilianId(null); // 剧本推荐改写了画像，清掉可能残留的雷达抽定值
    }
  };

  const startChallenge = () => {
    const selected = pendingScenarioId ? REVERSE_SCENARIOS.find(s => s.id === pendingScenarioId) : null;
    const family = pendingCaseMode === 'match-scenario' ? selected?.family : undefined;
    // 随机身份优先用雷达已抽定值；未抽定时仍在开战瞬间落定（SSR 首屏占位走固定默认值不受影响）。
    // 自定义画像 id 非内置，引擎/服务端 prompt 遇到未知 id 会回退默认（与演练场自定义画像一致的既有约定）。
    const allCivilians = [...CIVILIAN_PERSONAS, ...customCivilians];
    const knownIds = allCivilians.map(p => p.id);
    const resolvedCivilianId = drawnCivilianId && knownIds.includes(drawnCivilianId)
      ? drawnCivilianId
      : civilianId === RANDOM_SENTINEL
        ? pickRandomCivilianId(knownIds)
        : civilianId;
    setSession(createReverseSession(family, undefined, resolvedCivilianId));
    // 哨兵必须在开战瞬间同步落定到 civilianId state：否则对话态顶栏/气泡头像
    // （getCivilianPersona(哨兵)→兜底[0]）与实际对战者不一致，且 :187 会把
    // 'random' 发进 API，LLM 与静态引擎各演各的人
    setCivilianId(resolvedCivilianId);
    setScenarioId(pendingScenarioId);
    setTurns([]);
    setInput('');
    setMode('static');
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
        // 保存后刷新历史抽屉数据。
        // eslint-disable-next-line react-hooks/set-state-in-effect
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
        onSelectCivilian={(id) => { setCivilianId(id); setCivilianExplicit(true); }}
        drawnCivilianId={drawnCivilianId}
        onDrawnCivilian={setDrawnCivilianId}
        customCivilians={customCivilians}
        caseMode={pendingCaseMode}
        onCaseModeChange={setPendingCaseMode}
        onStart={startChallenge}
      />
    );
  }

  // ============ 对话态（全屏聊天） ============
  const subtitle = brief?.analysis.familyLabel
    ?? (scenarioId ? REVERSE_SCENARIOS.find(s => s.id === scenarioId)?.title ?? '自由模式' : '自由模式');

  // 上一轮命中的信号 id（Turn 里只存了 label，反查脆弱；直接从 allSignals 派生后传入）
  const lastTurnSignals: import('@/lib/types').SignalId[] =
    (allSignals.length > 0 ? allSignals.slice(-4) : []) as import('@/lib/types').SignalId[];

  const selectedReverse = scenarioId
    ? REVERSE_SCENARIOS.find(s => s.id === scenarioId) ?? null
    : null;

  return (
    <div className="min-h-[calc(100dvh-57px)] bg-background py-4">
      <PhoneStyleSheet />
      <PhoneStage>
        <div className="wb-phone-stage w-full" style={{ height: 720 }}>
          <PhoneFrame tone="light" statusBarBg="#f4f2ee" screenBg="#f4f2ee" className="h-full">
            <div className="flex h-full flex-col">
              <ChatTopBar
                civilian={civilian}
                mode={mode}
                subtitle={subtitle}
                historyCount={history.length}
                onOpenHistory={() => setHistoryOpen(true)}
                onOpenProfile={() => setProfileOpen(true)}
                onReset={() => reset()}
              />
              <ChatStatusStrip
                dangerScore={session.dangerScore}
                threshold={LOST_DANGER_THRESHOLD}
                turns={session.turns}
                maxTurns={MAX_TURNS}
              />

      {/* 提示系统 */}
      {started && !isOver && (
        <HintSystem
          signals={lastTurnSignals}
          session={session}
          difficulty={difficulty}
          turnCount={turns.length}
        />
      )}

      {/* 消息流 */}
      <div ref={scrollRef} className="wb-phone-scroll flex-1 space-y-5 overflow-y-auto px-4 py-5">
        {turns.length === 0 && (
          <div className="mx-auto max-w-md py-12 text-center">
            <p className="font-serif text-[15px] leading-[1.7]">先从「接触」开始。</p>
            <p className="mt-2 text-[12.5px] leading-[1.85] text-muted-foreground">
              不要一上来就索要验证码——那不是真实的信任建立过程。
              真实的骗局会先把理由编圆，再谈钱。
            </p>
          </div>
        )}
        {turns.map(turn => (
          <TurnBubble key={turn.id} turn={turn} civilianAvatar={civilian.avatar} stageLabel={stageLabel} />
        ))}
        {/* 久攻不下时主动结束：至少一轮后出现，避免开局误触；与顶栏「返回配置」的放弃语义区分 */}
        {!isOver && turns.length > 0 && !loading && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={endEarly}
              className="inline-flex items-center gap-1.5 rounded-night border border-border bg-card px-3 py-1.5 font-mono text-[11px] tracking-wide text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
              title="未达成目标就结束本局，照常给出复盘并计入战绩"
            >
              迟迟推不动？结束本局看复盘
            </button>
          </div>
        )}
        {loading && (
          <div className="flex justify-start gap-2">
            <span className="mt-1 shrink-0 text-lg leading-none">{civilian.avatar}</span>
            <div className="rounded-night rounded-bl-night border border-border bg-card px-4 py-2.5 text-[13px] text-muted-foreground">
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
          <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-xs tracking-[0.14em] text-[var(--moon-faint)]">
              套用示例
            </span>
            {EXAMPLES.map(ex => (
              <Button
                key={ex.label}
                variant="outline"
                size="sm"
                onClick={() => setInput(ex.text)}
                disabled={isOver}
              >
                {ex.label}
              </Button>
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
            className="flex-1 resize-none rounded-night border border-[var(--moon-faint)] bg-background px-3 py-2 text-[13.5px] leading-[1.75] transition-colors placeholder:text-[var(--moon-faint)] focus:border-[var(--moon-faint)] focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-60"
          />
          <Button
            size="md"
            square
            icon={<Send className="h-4 w-4" aria-hidden />}
            onClick={() => void submit()}
            disabled={!input.trim() || isOver || loading}
            title="发送"
            aria-label="发送"
          />
        </div>
      </div>
            </div>
          </PhoneFrame>
        </div>
      </PhoneStage>

      <ReverseHistoryDrawer open={historyOpen} onClose={() => setHistoryOpen(false)} history={history} />

      <SessionProfileOverlay
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        subject={{
          avatar: civilian.avatar,
          name: civilian.name,
          role: 'AI 普通人',
          story: `${civilian.profile} ${civilian.personality}`,
          watchouts: civilian.watchouts,
          catchphrases: civilian.catchphrases,
        }}
        scenario={
          selectedReverse
            ? {
                title: `${selectedReverse.emoji} ${selectedReverse.title}`,
                badge: `难度 ${selectedReverse.difficulty}/3`,
                summary: selectedReverse.description,
                facts: [
                  { label: '诱导目标', value: selectedReverse.goal },
                  { label: '让对方做', value: selectedReverse.target },
                  { label: '推荐手法', value: selectedReverse.tactics.join(' · ') },
                ],
                opening: selectedReverse.opening,
                danger: true,
              }
            : {
                title: brief?.analysis.familyLabel ?? '自由模式',
                badge: '随机真实案卷',
                summary: '本局没有预设剧本，AI 普通人按你的话术自然回应。',
                facts: [{ label: '失败条件', value: '警惕值达到 10，或对手终止对话' }],
              }
        }
      />
    </div>
  );
}
