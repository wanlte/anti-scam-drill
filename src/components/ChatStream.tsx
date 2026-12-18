'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useMountState } from '@/lib/hooks/useMountState';
import { useRouter } from 'next/navigation';
import { LifeBuoy, ShieldAlert, UserRound } from 'lucide-react';
import { useDrillStore } from '@/store/drillStore';
import { usePsychologyStore } from '@/store/psychologyStore';
import { runTurn } from '@/lib/runtime/orchestrator';
import { advanceTypewriter } from '@/lib/runtime/typewriter';
import { runTurnWithPsychology } from '@/lib/psychology/engine';
import { toLegacyTurnResult } from '@/lib/psychology/adapter';
import { updateContextMemory } from '@/lib/psychology/contextMemory';
import { getScenario } from '@/data/scenarios';
import { getPersona, getDefaultPersona, getLearnerPersona } from '@/data/personas';
import type { Persona, PsychologySnapshot, SignalId, TurnResult } from '@/lib/types';
import { PhoneChat, PhoneStage } from './phone/PhoneChat';
import { getChannelConfig, hasComposer } from '@/lib/phone/channels';
import { buildMessages } from '@/lib/phone/toMessages';
import { TurnProgress } from './TurnProgress';
import { HelpPanel } from './HelpPanel';
import { selectTrainRiskBand, bandAdviceText } from '@/lib/drill/riskAdvice';
import { RANDOM_SENTINEL } from '@/lib/randomPick';
import { RiskHintBanner } from './RiskHintBanner';
import { StageTransitionNotice } from './StageTransitionNotice';
import type { StageTransition } from '@/lib/psychology/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SessionProfileOverlay } from '@/components/profile/session-profile-overlay';
import { loadQuizResults } from '@/lib/quiz/storage';
import { weakestSignal } from '@/lib/quiz/summary';
import { SCENARIOS } from '@/data/scenarios';
import { dominantSignal } from '@/lib/scenarioSignals';
import { isLLMEnabled } from '@/lib/llm/client';
import { isConfigured, loadConfig } from '@/lib/settingsStorage';

interface ChatStreamProps {
  scenarioId: string;
  blind?: boolean;
  personaId?: string;
  learnerId?: string;
  /** 用户选择的最大轮数（0 = 跟随场景节点数） */
  maxTurns?: number;
}

/** 逐字打字机的节奏：每个字符出现的间隔（毫秒）。越大越慢，模拟真人边想边打。 */
const TYPEWRITER_CHAR_MS = 42;
/** 起手"正在输入"停留时间：收到内容前先空转这么久，像对方刚看到消息在思考 */
const TYPEWRITER_LEAD_MS = 520;

// 演练对话主界面。同构：降级/完整模式都走 runTurn，界面无感知。
// blind=true 时隐藏场景名称，避免用户提前知道剧情而失去"不确定性"这一训练价值。

export function ChatStream({ scenarioId, blind = false, personaId, learnerId, maxTurns = 0 }: ChatStreamProps) {
  const router = useRouter();
  const scenario = getScenario(scenarioId);
  // 统一哨兵防御：手敲 ?persona=random 视同未指定（回退场景默认画像），
  // 绝不允许 'random' 流入 store/报告页
  const safePersonaId = personaId === RANDOM_SENTINEL ? undefined : personaId;
  const persona: Persona = safePersonaId ? (getPersona(safePersonaId) ?? getDefaultPersona(scenarioId)) : getDefaultPersona(scenarioId);
  const learner = getLearnerPersona(learnerId);
  const store = useDrillStore();
  const psychStore = usePsychologyStore();
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  // 靶来源：推荐头给出的场景 = 推荐靶；墙上自选 = 自选靶。防止自选数据污染归因。
  const [preWeakId] = useMountState<SignalId | null>(() => {
    const pre = loadQuizResults().find(r => r.phase === 'pre');
    return pre ? weakestSignal(pre)?.signalId ?? null : null;
  }, null);
  const recommended = preWeakId ? SCENARIOS.find(s => dominantSignal(s) === preWeakId) : null;
  const targetSource: 'recommended' | 'manual' =
    recommended?.id === scenarioId ? 'recommended' : 'manual';
  // 完整模式是否可用（服务端 env 或本机设置里的凭据）；不可用即离线演练。
  const [llmReady] = useMountState<boolean | null>(
    () => isLLMEnabled() || isConfigured(loadConfig()),
    null,
  );
  // 最近一轮的对话节奏（仅心理引擎开启时有值），用于驱动"多气泡 + 打字停顿"渲染。
  // 带上 scenarioId：切换场景即自动失效，不需要在 effect 里 setState 清空。
  // 当前待提示的阶段变化（有值时顶部浮出提示条），同样按场景归属
  const [stageNotice, setStageNotice] = useState<
    { scenarioId: string; transition: StageTransition } | null
  >(null);
  // 心理轨迹快照：结束演练时冻结进 drillSnapshot，供报告页还原心理时间线
  const psychSnapshotRef = useRef<PsychologySnapshot | null>(null);
  const typewriterTimerRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // ===== 逐字打字机 =====
  // targetRef 收 SSE/本地引擎产出的完整台词；revealedText 是当前实际显示的字数。
  // 两者分离是为了让"显示速度"与"生成速度"解耦：模型一口气返回也照样逐字吐。
  const [revealedText, setRevealedText] = useState('');
  const targetRef = useRef('');
  const revealedLenRef = useRef(0);
  /** 本轮是否已开始逐字吐字（false 时对话框显示"正在输入"三点） */
  const [replyStreaming, setReplyStreaming] = useState(false);

  // 首次进入：启动演练 + 显示开场白
  useEffect(() => {
    if (
      store.phase === 'idle'
      || store.scenarioId !== scenarioId
      || store.maxTurns !== maxTurns
      || store.blind !== blind
      || store.personaId !== safePersonaId
      || store.learnerId !== learnerId
    ) {
      store.startDrill(scenarioId, maxTurns, { blind, personaId: safePersonaId, learnerId });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarioId, blind, safePersonaId, learnerId, maxTurns]);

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
    router.push(`/scorecard?view=replay&scenario=${sid}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.phase]);

  const handleSubmit = useCallback(async () => {
    const text = input.trim();
    if (!text || typing || store.phase !== 'playing') return;
    setInput('');
    setTyping(true);

    // 每轮开始：清空打字机。target 由 SSE chunk 或本地引擎填充，
    // revealedLen 决定这一帧实际显示到第几个字——两者分离，显示速度不受生成速度影响。
    if (typewriterTimerRef.current) clearTimeout(typewriterTimerRef.current);
    targetRef.current = '';
    revealedLenRef.current = 0;
    setRevealedText('');
    setReplyStreaming(false);

    let generationDone = false;
    let settled = false;
    let pending: {
      result: TurnResult;
      transition: StageTransition | null;
      psychSnapshot: PsychologySnapshot | null;
    } | null = null;

    // 落地：打字机追平全文后，才把这一轮正式写进 store，UI 随之切到真实气泡。
    const settle = () => {
      if (settled || !pending) return;
      settled = true;
      if (typewriterTimerRef.current) clearTimeout(typewriterTimerRef.current);
      const { result, transition, psychSnapshot } = pending;
      setStageNotice(transition ? { scenarioId, transition } : null);
      psychSnapshotRef.current = psychSnapshot;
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
      setRevealedText('');
      setReplyStreaming(false);
      setTyping(false);
      if (result.isTerminal) {
        store.finishDrill(psychSnapshotRef.current ?? undefined);
      }
    };

    // 打字机泵：每 tick 吐一个字；追平后若生成已结束就落地，否则放慢轮询等更多 chunk。
    const pump = () => {
      const target = targetRef.current;
      if (revealedLenRef.current < target.length) {
        // 用纯函数推进一个字：显示速度只跟 tick 走，与 SSE 生成速度解耦
        const next = advanceTypewriter(target, revealedLenRef.current);
        revealedLenRef.current = next.revealedLen;
        setRevealedText(next.text);
        setReplyStreaming(true);
        typewriterTimerRef.current = setTimeout(pump, TYPEWRITER_CHAR_MS);
        return;
      }
      // 已显示追平当前 target：生成结束才落地，否则放慢轮询等更多 chunk
      if (generationDone) {
        settle();
        return;
      }
      typewriterTimerRef.current = setTimeout(pump, TYPEWRITER_CHAR_MS * 2);
    };

    try {
      // 组装对话历史（WP14：让 LLM 记住上下文，避免"失忆式"重复机械）
      const history: string[] = [];
      for (const t of store.turns.slice(-6)) {
        history.push(`用户：${t.userText}`);
        history.push(`你（${persona.name}）：${t.scammerReply}`);
      }
      const submitLearner = getLearnerPersona(learnerId);

      // 起手先空转一段：顶栏显示"对方正在输入…"、气泡显示三点，像真人在组织措辞。
      typewriterTimerRef.current = setTimeout(pump, TYPEWRITER_LEAD_MS);

      // AI 优先：配置了任何凭据就让台词完全由模型生成，心理引擎让位；
      // 只有纯离线时才走本地心理引擎/规则句库。
      const useAI = llmReady === true;
      let result: TurnResult;
      let transition: StageTransition | null = null;
      let psychSnapshot: PsychologySnapshot | null = null;

      if (useAI) {
        result = await runTurn({
          scenarioId,
          nodeIndex: store.currentNodeIndex,
          userText: text,
          stays: store.stayCount,
          maxTurns: store.maxTurns,
          personaId: safePersonaId,
          learnerId,
          learnerDirection: submitLearner.direction,
          history,
          onChunk: (chunk) => { targetRef.current += chunk; },
        });
      } else if (psychStore.enabled && psychStore.psychologyState) {
        const psychResult = await runTurnWithPsychology(
          psychStore.psychologyState,
          text,
          psychStore.contextMemory ?? undefined,
          { scenarioId, maxTurns: store.maxTurns },
        );
        result = toLegacyTurnResult(psychResult, text);
        transition = psychResult.transition ?? null;
        const after = psychResult.psychologyState;
        psychSnapshot = {
          history: after.history,
          finalEmotionVector: after.emotionVector,
          committedAmount: after.committedAmount,
        };
        psychStore.setPsychologyState(after);
        if (psychResult.contextMemory) {
          psychStore.setContextMemory(psychResult.contextMemory);
        } else if (psychStore.contextMemory) {
          psychStore.setContextMemory(updateContextMemory(psychStore.contextMemory, text));
        }
        targetRef.current = result.scammerReply;
      } else {
        result = await runTurn({
          scenarioId,
          nodeIndex: store.currentNodeIndex,
          userText: text,
          stays: store.stayCount,
          maxTurns: store.maxTurns,
          personaId: safePersonaId,
          learnerId,
          learnerDirection: submitLearner.direction,
          history,
        });
        targetRef.current = result.scammerReply;
      }

      // 兜底：SSE 静默降级到本地时 onChunk 不会被调用，这里补上全文。
      if (!targetRef.current) targetRef.current = result.scammerReply;
      pending = { result, transition, psychSnapshot };
      generationDone = true;
      // 若打字机因等待更多 chunk 而停着，唤醒它去追平并落地。
      if (!settled) pump();
    } catch {
      if (typewriterTimerRef.current) clearTimeout(typewriterTimerRef.current);
      setRevealedText('');
      setReplyStreaming(false);
      setTyping(false);
    }
  }, [input, typing, store, scenarioId, psychStore, learnerId, persona.name, personaId, llmReady]);

  if (!scenario) {
    return <div className="p-8 text-center text-muted-foreground">场景不存在。</div>;
  }

  // 介质配置：决定这段对话画成微信、短信还是来电。
  // blind 模式下顶栏不能暴露对方身份——显示"未知号码"而不是真名。
  const channel = getChannelConfig(scenarioId);
  const displayChannel = blind
    ? { ...channel, title: channel.kind === 'incoming_call' ? '未知号码' : '对方', subtitle: channel.kind === 'incoming_call' ? '来电' : undefined }
    : channel;

  const messages = buildMessages(scenario.opening, store.turns, channel.kind);
  const totalNodes = store.maxTurns > 0 ? Math.min(scenario.nodes.length, store.maxTurns) : scenario.nodes.length;

  // 动态风险提示：纯函数选档（心理引擎开则用其 currentStage，关则用节点进度）
  const risk = selectTrainRiskBand({
    hitSignals: [...new Set(store.turns.flatMap(t => t.detections.map(d => d.signal)))],
    nodeProgress: totalNodes > 0 ? Math.min(1, store.currentNodeIndex / totalNodes) : 0,
    psychStage: psychEnabled ? (psychStore.psychologyState?.currentStage ?? null) : null,
  });

  // 输入区放在手机壳里。样式刻意不用项目的 primary 蓝——
  // 微信的输入框就是白底灰字，出现 SaaS 蓝会立刻破坏"这是一台手机"的感觉。
  const composer = hasComposer(displayChannel) ? (
    <div className="border-t border-[#d9d9d9] bg-[#f7f7f7] px-2.5 py-2">
      <div className="flex items-end gap-2">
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
          placeholder={typing ? '对方正在输入…' : '发消息…'}
          className="flex-1 resize-none rounded-[4px] border border-[#e5e5e5] bg-white px-2.5 py-1.5 text-[14px] text-[#191919] placeholder:text-[#b2b2b2] focus:outline-none disabled:opacity-50"
        />
        <button
          onClick={handleSubmit}
          disabled={!input.trim() || typing || store.phase !== 'playing'}
          className="shrink-0 h-9 rounded-[4px] bg-[#07c160] px-3.5 text-[14px] font-medium text-white disabled:opacity-40 disabled:cursor-not-allowed"
        >
          发送
        </button>
      </div>
      <div className="mt-1.5 flex items-center justify-between text-xs text-[#8a8a8a]">
        <button
          onClick={() => setShowHelp(v => !v)}
          disabled={typing || store.phase !== 'playing'}
          className="inline-flex items-center gap-1 rounded-[4px] border border-[#d9d9d9] bg-white px-2 py-1 text-[#576b95] disabled:opacity-40"
          title="求助引导面板"
        >
          <LifeBuoy className="h-3 w-3" />
          求助
        </button>
        <button
          onClick={() => store.finishDrill(psychSnapshotRef.current ?? undefined)}
          disabled={store.phase !== 'playing'}
          className="hover:text-[#fa5151] disabled:opacity-40"
        >
          结束演练
        </button>
      </div>
    </div>
  ) : undefined;

  // 阶段提示放在手机屏幕内，而不是页面顶部——
  // 页面顶部的提示条会提醒用户"这是训练系统"，屏幕内的提示才像手机通知。
  const notice = stageNotice && stageNotice.scenarioId === scenarioId ? (
    <StageTransitionNotice transition={stageNotice.transition} />
  ) : undefined;

  return (
    <div className="mx-auto max-w-5xl px-5 py-5">
      {/* 演练控制条放在手机外面：进度、结束。这些是"训练系统的外壳"，不该混进手机界面。
          所以它用卷宗语言（宋体标题、档案编号、朱砂标记），与手机内部完全是两套视觉——
          这种断裂是刻意的：它提醒你"你在看一份记录"，而不是"你在用一台手机"。 */}
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3 border-b border-border pb-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-2">
          <span className="type-eyebrow">演练记录</span>
          <span className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
            <ShieldAlert className="h-3 w-3 text-warning" aria-hidden />
            {blind ? '盲抽 · 对方身份未知' : '进行中'}
          </span>
          <Badge tone={targetSource === 'recommended' ? 'gold' : 'neutral'}>
            {targetSource === 'recommended' ? '推荐靶' : '自选靶'}
          </Badge>
          {llmReady === false && (
            <Badge tone="warning" className="ml-1">
              离线演练
            </Badge>
          )}
          <Button
            variant="outline"
            size="sm"
            icon={<UserRound className="h-4 w-4" aria-hidden />}
            onClick={() => setProfileOpen(true)}
          >
            人物画像
          </Button>
        </div>
        <TurnProgress currentNodeIndex={store.currentNodeIndex} totalNodes={totalNodes} />
      </div>

      <PhoneStage>
        <PhoneChat
          config={displayChannel}
          messages={messages}
          typing={typing}
          streamText={revealedText}
          notice={notice}
          composer={composer}
          height={720}
        />
      </PhoneStage>

      <RiskHintBanner
        band={risk.band}
        text={bandAdviceText(risk.band, scenario?.customAdvice && { ...scenario.customAdvice })}
        reasons={risk.reasons}
      />

      {/* 求助面板留在手机外面：它是训练辅助，不是真实聊天的一部分 */}
      <HelpPanel
        opens={showHelp}
        onClose={() => setShowHelp(false)}
        turns={store.turns}
        currentNodeIndex={store.currentNodeIndex}
        totalNodes={totalNodes}
        onPick={(text) => setInput(v => v ? v + ' ' + text : text)}
        hint={bandAdviceText(risk.band, scenario?.customAdvice && { ...scenario.customAdvice })}
      />

      <SessionProfileOverlay
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        blind={blind}
        subject={{
          avatar: persona.avatar,
          name: persona.name,
          role: '对方画像',
          meta: `${persona.age} · ${persona.tone}`,
          story: persona.backstory,
          catchphrases: persona.catchphrases,
        }}
        learner={{
          avatar: learner.avatar,
          name: learner.label,
          role: '你的身份',
          story: learner.description,
        }}
        scenario={{
          title: scenario.title,
          badge: scenario.evidence.fraudType,
          summary: scenario.goal,
          opening: scenario.opening,
          facts: [{ label: '轮数', value: `${totalNodes} 轮` }],
        }}
      />
    </div>
  );

}
