'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { LifeBuoy, Send, Sparkles } from 'lucide-react';
import { useDrillStore } from '@/store/drillStore';
import { usePsychologyStore } from '@/store/psychologyStore';
import { runTurn } from '@/lib/runtime/orchestrator';
import { runTurnWithPsychology } from '@/lib/psychology/engine';
import { toLegacyTurnResult } from '@/lib/psychology/adapter';
import { updateContextMemory } from '@/lib/psychology/contextMemory';
import { getScenario } from '@/data/scenarios';
import { getPersona, getDefaultPersona, getLearnerPersona } from '@/data/personas';
import type { Persona, PsychologySnapshot } from '@/lib/types';
import { Typewriter } from './Typewriter';
import { TurnProgress } from './TurnProgress';
import { HelpPanel } from './HelpPanel';
import { PsychologyDashboard } from './PsychologyDashboard';
import { StageTransitionNotice } from './StageTransitionNotice';
import { MultiBubble, computeRhythmDuration } from './MultiBubble';
import type { DialogueRhythm, StageTransition } from '@/lib/psychology/types';

interface ChatStreamProps {
  scenarioId: string;
  blind?: boolean;
  personaId?: string;
  learnerId?: string;
  /** 用户选择的最大轮数（0 = 跟随场景节点数） */
  maxTurns?: number;
}

// 演练对话主界面。同构：降级/完整模式都走 runTurn，界面无感知。
// blind=true 时隐藏场景名称，避免用户提前知道剧情而失去"不确定性"这一训练价值。

export function ChatStream({ scenarioId, blind = false, personaId, learnerId, maxTurns = 0 }: ChatStreamProps) {
  const router = useRouter();
  const scenario = getScenario(scenarioId);
  const persona: Persona = personaId ? (getPersona(personaId) ?? getDefaultPersona(scenarioId)) : getDefaultPersona(scenarioId);
  const store = useDrillStore();
  const psychStore = usePsychologyStore();
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [showTypewriter, setShowTypewriter] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  // 最近一轮的对话节奏（仅心理引擎开启时有值），用于驱动"多气泡 + 打字停顿"渲染。
  // 带上 scenarioId：切换场景即自动失效，不需要在 effect 里 setState 清空。
  const [lastRhythm, setLastRhythm] = useState<
    { scenarioId: string; turnIndex: number; rhythm: DialogueRhythm } | null
  >(null);
  // 当前待提示的阶段变化（有值时顶部浮出提示条），同样按场景归属
  const [stageNotice, setStageNotice] = useState<
    { scenarioId: string; transition: StageTransition } | null
  >(null);
  // 心理轨迹快照：结束演练时冻结进 drillSnapshot，供报告页还原心理时间线
  const psychSnapshotRef = useRef<PsychologySnapshot | null>(null);
  const typewriterTimerRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 首次进入：启动演练 + 显示开场白
  useEffect(() => {
    if (
      store.phase === 'idle'
      || store.scenarioId !== scenarioId
      || store.maxTurns !== maxTurns
      || store.blind !== blind
      || store.personaId !== personaId
      || store.learnerId !== learnerId
    ) {
      store.startDrill(scenarioId, maxTurns, { blind, personaId, learnerId });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarioId, blind, personaId, learnerId, maxTurns]);

  // 进入演练时从 localStorage 恢复心理引擎开关
  const hydratePsychology = usePsychologyStore(s => s.hydrate);
  useEffect(() => {
    hydratePsychology();
  }, [hydratePsychology]);

  // 切换场景即视为新一局：重置心理状态，保证从 contact 阶段重新开始。
  // lastRhythm / stageNotice 绑定 scenarioId，切换后自然失效，无需在此清空。
  const resetPsychology = usePsychologyStore(s => s.resetPsychology);
  const initPsychology = usePsychologyStore(s => s.initPsychology);
  const psychEnabled = usePsychologyStore(s => s.enabled);
  useEffect(() => {
    resetPsychology();
    psychSnapshotRef.current = null;
    if (psychEnabled) initPsychology();
    // 仅在切换场景时重置，避免每轮对话清空状态
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarioId]);

  // 打字机动画定时器清理（组件卸载时防止泄漏）
  useEffect(() => {
    return () => {
      if (typewriterTimerRef.current) {
        clearTimeout(typewriterTimerRef.current);
      }
    };
  }, []);

  // settled 后跳转报告
  useEffect(() => {
    if (store.phase === 'settled' && store.snapshot) {
      // 保存到 history
      import('@/lib/storage').then(m => m.saveHistory(store.snapshot!));
      // 累加反诈段位经验（WP14 可玩性评分）
      if (store.metrics) {
        import('@/lib/personaStorage').then(m => m.addDrillScore(store.metrics!.score));
      }
      const sid = store.snapshot.scenarioId;
      router.push(`/report?scenario=${sid}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.phase]);

  const handleSubmit = useCallback(async () => {
    const text = input.trim();
    if (!text || typing || store.phase !== 'playing') return;
    setInput('');
    setTyping(true);

    try {
      // 组装对话历史（WP14：让 LLM 记住上下文，避免"失忆式"重复机械）
      const history: string[] = [];
      for (const t of store.turns.slice(-6)) {
        history.push(`用户：${t.userText}`);
        history.push(`你（${persona.name}）：${t.scammerReply}`);
      }

      const learner = getLearnerPersona(learnerId);

      // 心理引擎条件分支：enabled=true 时使用新引擎，否则走旧路径
      let result;
      let rhythm: DialogueRhythm | null = null;
      let psychResultTransition: StageTransition | null = null;
      let psychSnapshot: PsychologySnapshot | null = null;
      if (psychStore.enabled && psychStore.psychologyState) {
        // 新引擎路径
        const psychResult = await runTurnWithPsychology(
          psychStore.psychologyState,
          text,
          psychStore.contextMemory ?? undefined,
          { scenarioId, maxTurns: store.maxTurns },
        );
        // 转换为旧格式
        result = toLegacyTurnResult(psychResult, text);
        rhythm = psychResult.rhythm;
        psychResultTransition = psychResult.transition ?? null;
        // 从"本轮之后"的新状态取轨迹，而不是闭包里那个渲染期的旧 state
        const after = psychResult.psychologyState;
        psychSnapshot = {
          history: after.history,
          finalEmotionVector: after.emotionVector,
          committedAmount: after.committedAmount,
        };
        // 更新心理引擎状态
        psychStore.setPsychologyState(after);
        // 用引擎返回的记忆覆盖（里面已累积 recentReplies，判重依赖它）
        if (psychResult.contextMemory) {
          psychStore.setContextMemory(psychResult.contextMemory);
        } else if (psychStore.contextMemory) {
          psychStore.setContextMemory(updateContextMemory(psychStore.contextMemory, text));
        }
      } else {
        // 旧引擎路径
        result = await runTurn({
          scenarioId,
          nodeIndex: store.currentNodeIndex,
          userText: text,
          stays: store.stayCount,
          maxTurns: store.maxTurns,
          personaId,
          learnerId,
          learnerDirection: learner.direction,
          history,
        });
      }

      // 触发打字机动画
      setShowTypewriter(true);

      // 记录本轮节奏，供渲染层决定是否拆成多个气泡
      setLastRhythm(
        rhythm ? { scenarioId, turnIndex: store.turns.length, rhythm } : null,
      );

      // 阶段变化提示（仅心理引擎路径会带 transition）
      setStageNotice(
        psychResultTransition ? { scenarioId, transition: psychResultTransition } : null,
      );

      // 冻结一份心理轨迹，结束演练时写进快照
      psychSnapshotRef.current = psychSnapshot;

      // 注入 turn
      store.appendTurn({
        nodeIndex: store.currentNodeIndex,
        userText: text,
        scammerReply: result.scammerReply,
        detections: result.detections,
        intent: result.intent,
        defense: result.defense,
        stage: result.stage,
        nextNodeIndex: result.nextNodeIndex,
        isTerminal: result.isTerminal,
      });

      // 打字机/多气泡动画结束后切换状态
      const fullLen = result.scammerReply.length;
      // 有节奏信息时，按节奏实际播放时长计时；否则沿用原估算
      const animationMs = rhythm
        ? Math.min(20000, computeRhythmDuration(rhythm))
        : Math.min(3000, fullLen * 40 + 200);
      typewriterTimerRef.current = setTimeout(() => {
        setTyping(false);
        setShowTypewriter(false);
        if (result.isTerminal) {
          store.finishDrill(psychSnapshotRef.current ?? undefined);
        }
      }, animationMs);
    } catch {
      setTyping(false);
    }
  }, [input, typing, store, scenarioId, psychStore]);

  if (!scenario) {
    return <div className="p-8 text-center text-muted-foreground">场景不存在。</div>;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-5 flex flex-col h-[calc(100vh-120px)]">
      {/* 顶部：场景标题 + 进度 */}
      <div className="flex items-center justify-between gap-4 mb-4 pb-4 border-b border-border">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-primary-soft text-lg">
            {persona.avatar}
          </div>
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground">
              {blind ? '随机盲抽 · 对方身份未知' : `正在与「${scenario.title}」对话`}
            </div>
            <div className="font-semibold text-foreground truncate">
              {blind ? '对方' : persona.name}
            </div>
          </div>
        </div>
        <TurnProgress
          currentNodeIndex={store.currentNodeIndex}
          totalNodes={store.maxTurns > 0 ? Math.min(scenario.nodes.length, store.maxTurns) : scenario.nodes.length}
        />
      </div>

      {/* 心理状态仪表盘（仅在心理引擎开启且已初始化时显示） */}
      {psychEnabled && psychStore.psychologyState && (
        <div className="mb-4">
          <PsychologyDashboard state={psychStore.psychologyState} />
        </div>
      )}

      {/* 阶段变化提示：对方话术链推进/回退时浮出，4 秒后自动消失 */}
      {stageNotice && stageNotice.scenarioId === scenarioId && (
        <div className="mb-3">
          <StageTransitionNotice transition={stageNotice.transition} />
        </div>
      )}

      {/* 对话区 */}
      <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1">
        {/* 开场白 */}
        {store.turns.length === 0 && (
          <Bubble side="scammer" avatar={persona.avatar}>
            {scenario.opening}
          </Bubble>
        )}

        {store.turns.map(turn => {
          const isLatest = turn.turnIndex === store.turns.length - 1;
          const rhythm = isLatest
            && lastRhythm?.scenarioId === scenarioId
            && lastRhythm.turnIndex === turn.turnIndex
            ? lastRhythm.rhythm
            : null;
          const useRhythm = !!rhythm && isLatest && showTypewriter && typing;

          return (
            <div key={turn.turnIndex} className="space-y-3">
              <Bubble side="user">{turn.userText}</Bubble>
              {useRhythm && rhythm ? (
                // 心理引擎路径：按节奏拆成多个气泡，每句前先"正在输入"
                <MultiBubble
                  text={turn.scammerReply}
                  rhythm={rhythm}
                  renderPart={(content, key, isTyping) => (
                    <Bubble side="scammer" avatar={isTyping ? undefined : persona.avatar}>
                      {content}
                    </Bubble>
                  )}
                />
              ) : (
                <Bubble side="scammer" avatar={persona.avatar}>
                  {isLatest && showTypewriter && typing ? (
                    <Typewriter text={turn.scammerReply} />
                  ) : (
                    turn.scammerReply
                  )}
                </Bubble>
              )}
            </div>
          );
        })}

        {/* 正在输入 */}
        {typing && store.turns.length > 0 && (
          <Bubble side="scammer">
            <span className="inline-flex items-center gap-1.5 py-1">
              <Sparkles className="h-3 w-3 text-primary animate-pulse" />
              <span className="inline-flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce [animation-delay:.15s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce [animation-delay:.3s]" />
              </span>
            </span>
          </Bubble>
        )}
      </div>

      {/* 输入区 */}
      <div className="border-t border-border pt-3">
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            rows={2}
            disabled={store.phase !== 'playing'}
            placeholder={typing ? '对方正在输入… 你可以先在心里想好，等一下回车发送' : '输入你的回应… 回车发送（Shift+Enter 换行）'}
            className="flex-1 resize-none rounded-control border border-input bg-card px-3.5 py-2.5 text-sm text-foreground placeholder:text-neutral-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition disabled:opacity-50"
          />
          <button
            onClick={handleSubmit}
            disabled={!input.trim() || typing || store.phase !== 'playing'}
            className="shrink-0 h-[46px] inline-flex items-center gap-1.5 rounded-control bg-primary px-4 font-medium text-primary-foreground transition hover:bg-primary-dark disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Send className="h-4 w-4" />
            发送
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-neutral-500">
          <button
            onClick={() => setShowHelp(v => !v)}
            disabled={typing || store.phase !== 'playing'}
            className="inline-flex items-center gap-1 rounded-tag border border-border bg-card px-2 py-1 text-xs text-muted-foreground hover:text-warning hover:border-warning/40 transition disabled:opacity-40"
            title="求助引导面板"
          >
            <LifeBuoy className="h-3 w-3" />
            求助
          </button>
          <button
            onClick={() => store.finishDrill(psychSnapshotRef.current ?? undefined)}
            disabled={store.phase !== 'playing'}
            className="hover:text-danger transition disabled:opacity-40"
          >
            结束演练
          </button>
        </div>
      </div>

      {/* 求助面板 */}
      <HelpPanel
        opens={showHelp}
        onClose={() => setShowHelp(false)}
        turns={store.turns}
        currentNodeIndex={store.currentNodeIndex}
        totalNodes={store.maxTurns > 0 ? Math.min(scenario.nodes.length, store.maxTurns) : scenario.nodes.length}
        onPick={(text) => setInput(v => v ? v + ' ' + text : text)}
      />
    </div>
  );
}

function Bubble({ side, avatar, children }: { side: 'user' | 'scammer'; avatar?: string; children: React.ReactNode }) {
  const isUser = side === 'user';
  return (
    <div className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && avatar && (
        <span className="shrink-0 mb-0.5 text-xl" aria-hidden>{avatar}</span>
      )}
      <div className={`max-w-[82%] rounded-card px-4 py-2.5 text-sm leading-relaxed shadow-soft ${
        isUser
          ? 'bg-primary text-primary-foreground rounded-br-tag'
          : 'bg-card text-foreground border border-border rounded-bl-tag'
      }`}>
        {children}
      </div>
    </div>
  );
}

function HelpButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-1 rounded-tag border border-border bg-card px-2 py-1 text-xs text-muted-foreground hover:text-warning hover:border-warning/40 transition disabled:opacity-40"
      title="插入求助文本（求助轮不计独立识别率）"
    >
      <LifeBuoy className="h-3 w-3" />
      求助
    </button>
  );
}
