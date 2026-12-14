// 心理引擎核心
// 整合所有模块，实现 runTurnWithPsychology 主函数。

import type {
  PsychologyState,
  PsychologyTurnResult,
  ContextMemory,
  PsychologyHistoryEntry,
  StageTransition,
} from './types';
import type { CaseStageId } from '@/data/cases/types';
import { createDefaultEmotionVector, clamp } from './types';
import { extractEmotionDelta } from './extractor';
import { updateEmotionVector } from './updater';
import { computeStageTransition } from './stage';
import { selectStrategy, SCAM_STRATEGIES } from './strategy';
import type { SlotTemplate } from './dialogue';
import { pickScenarioDialogue, classifyUserSituation } from './scenarioDialogue';
import { createEmptyMemory, updateContextMemory, rememberReply } from './contextMemory';
import { computeSusceptibility, computeDefenseStrength, computeRiskLevel } from './utils';
import { computeRhythm } from './rhythm';
import { detectSignalsSync } from '@/lib/detect';

/**
 * 创建初始心理状态
 */
export function createInitialPsychologyState(): PsychologyState {
  return {
    emotionVector: createDefaultEmotionVector(),
    currentStage: 'contact',
    turnCount: 0,
    committedAmount: 0,
    history: [],
    recentReplies: [],
  };
}

/** 统计历史末尾连续处于某阶段的轮数 */
function trailingStageTurns(
  history: PsychologyHistoryEntry[],
  stage: CaseStageId,
): number {
  let n = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].stage === stage) n++;
    else break;
  }
  return n;
}

/**
 * 最近若干轮内是否刚回退过。
 *
 * 早期版本统计"历史末尾连续回退次数"，但中间只要有一轮是前进（reason='turn'），
 * 计数就被打断归零，于是 T8 回退、T10 前进、T11 又回退——横跳照样出现。
 * 真实骗子被质疑后不会每两轮退一次，因此改成滑动窗口：
 * 最近 ROLLBACK_WINDOW 轮内退过，就不许再退，逼它稳住或加码。
 */
const ROLLBACK_WINDOW = 3;

function recentRollbacks(history: PsychologyHistoryEntry[]): number {
  return history.slice(-ROLLBACK_WINDOW).filter(h => h.transitionReason === 'rollback').length;
}

/** 从用户话语里解析金额（元/块/万） */
function parseCommittedAmount(text: string): number {
  let total = 0;
  const re = /(\d+(?:\.\d+)?)\s*(元|块|万)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const n = parseFloat(m[1]);
    total += m[2] === '万' ? n * 10000 : n;
  }
  return total;
}

/**
 * 判断用户这轮是否"点出了具体破绽"。
 *
 * 只泛泛质疑（"真的吗""不太对劲"）不够——骗子天天被这么问，不会因此慌。
 * 真正让骗子心里一紧的是用户说出了**具体的、可以核对的细节**：
 * 卡号、工号、机构全称、时间地点。这类话意味着"对方可能已经查过了"。
 *
 * 同时要求警觉在这一轮**明显上升**（不是本来就高），
 * 否则连着几轮都撤回，就变成了机械动作。
 */
function pickRetractTrigger(
  userText: string,
  vigilance: number,
  prevVigilance: number,
): 'exposed' | 'threat' | null {
  const concreteProof = /(卡号|工号|编号|警号|支行|开户行|全称|几点|几号|哪个|具体|查过|核实过|打过|打过电话)/;
  // 威胁：用户直接说要报警/举报，骗子脱口而出硬话后撤回
  const threat = /(报警|举报|96110|110|投诉|报警了|叫警察)/;

  // 警觉明显上升（>=0.15）才算"被戳到"，避免本来就警觉时反复撤回
  const vigilanceJumped = vigilance - prevVigilance >= 0.15 || vigilance >= 0.75;

  if (threat.test(userText) && vigilanceJumped) return 'threat';
  if (concreteProof.test(userText) && vigilanceJumped) return 'exposed';
  return null;
}

/**
 * 执行一轮对话，返回完整的心理引擎结果
 * 流程：提取情感 → 更新向量 → 阶段转换 → 选择策略 → 更新记忆 → 选择台词
 *       → 信号检测 → 计算派生指标 → 计算节奏 → 终止判定 → 返回结果
 */
export async function runTurnWithPsychology(
  state: PsychologyState,
  userText: string,
  memory?: ContextMemory,
  options?: { scenarioId?: string; maxTurns?: number },
): Promise<PsychologyTurnResult> {
  // 1. 提取情感变化量
  const delta = extractEmotionDelta(userText);

  // 2. 更新情感向量
  const newEmotionVector = updateEmotionVector(state.emotionVector, delta);

  // 对方处于施压/索取阶段时，持续施压本身就会推高恐惧
  if (state.currentStage === 'pressure' || state.currentStage === 'request') {
    newEmotionVector.fear = clamp(newEmotionVector.fear + 0.05, 0, 1);
  }

  // 3. 阶段转换（带轮次兜底 + 最近回退抑制）
  const stageTurns = trailingStageTurns(state.history, state.currentStage);
  const transitionResult = computeStageTransition(
    state.currentStage,
    newEmotionVector,
    stageTurns,
    recentRollbacks(state.history),
  );
  const newStage = transitionResult.stage;
  const stageTransitioned = newStage !== state.currentStage;

  // 4. 选择策略
  const strategy = selectStrategy(newStage, newEmotionVector);

  // 5. 更新上下文记忆
  const currentMemory = memory ?? createEmptyMemory();
  const newMemory = updateContextMemory(currentMemory, userText);

  // 6. 更新 turnCount
  const newTurnCount = state.turnCount + 1;

  // 7. 选择台词（槽位台词 → 用户处境呼应 → 场景基础台词）
  //    槽位按"选中策略 → 同阶段其他策略"分组，保证接话能力不被随机策略抽签左右
  const previousSituation = memory ? classifyUserSituation(memory) : undefined;
  const siblingSlotTemplates = SCAM_STRATEGIES
    .filter(s => s.id !== strategy.id && s.applicableStages.includes(newStage))
    .map(s => s.slotTemplates)
    .filter((g): g is SlotTemplate[] => !!g && g.length > 0);
  const scammerReply = pickScenarioDialogue({
    scenarioId: options?.scenarioId,
    stage: newStage,
    memory: newMemory,
    turnCount: newTurnCount,
    fallbackTemplates: strategy.templates,
    slotTemplateGroups: [
      strategy.slotTemplates ?? [],
      ...siblingSlotTemplates,
    ],
    previousSituation,
    saidReplies: state.recentReplies ?? [],
  });

  // 8. 信号检测（对骗子回复做同步检测）
  const detections = detectSignalsSync(scammerReply, 'scammer');

  // 8.5 把本轮实际台词记入记忆，供后续轮次判重
  const memoryWithReply = rememberReply(newMemory, scammerReply);

  // 9. 计算派生指标
  const susceptibility = computeSusceptibility(newEmotionVector);
  const defenseStrength = computeDefenseStrength(newEmotionVector);
  const riskLevel = computeRiskLevel(newEmotionVector);

  // 10. 计算对话节奏
  //     "被点出破绽就撤回"是真实骗子最自然的掩饰动作：
  //     用户这轮警觉突然拉高、且提到了具体破绽（卡号/工号/机构名），
  //     骗子会撤回那条说漏嘴的消息——而不是硬着头皮改口。
  const retractTrigger = pickRetractTrigger(userText, newEmotionVector.vigilance, state.emotionVector.vigilance);
  const rhythm = computeRhythm(scammerReply, {
    vigilance: newEmotionVector.vigilance,
    trigger: retractTrigger,
  });

  // 11. 更新历史和状态
  const historyEntry: PsychologyHistoryEntry = {
    turn: newTurnCount,
    stage: newStage,
    emotionVector: newEmotionVector,
    userText,
    scammerReply,
    strategyId: strategy.id,
    transitionReason: stageTransitioned
      ? (transitionResult.reason ?? 'emotion')
      : undefined,
  };

  const newState: PsychologyState = {
    emotionVector: newEmotionVector,
    currentStage: newStage,
    turnCount: newTurnCount,
    committedAmount: state.committedAmount + parseCommittedAmount(userText),
    history: [...state.history, historyEntry],
    // 保留最近 6 句而不是 3 句：场景台词池通常只有 3~4 句，
    // 窗口若比池子还短，同一句会在"刚滑出窗口"时立刻被重新选中
    // （实测 T6 说过的"因为这笔退款比较特殊"在 T10 又出现一遍）。
    recentReplies: [...(state.recentReplies ?? []), scammerReply].slice(-6),
  };

  // 12. 终止判定
  const isTerminal =
    (newStage === 'review' &&
      trailingStageTurns([...state.history, historyEntry], newStage) >= 2) ||
    (newStage === 'review' && newEmotionVector.sunk_cost >= 0.8) ||
    (options?.maxTurns !== undefined &&
      options.maxTurns > 0 &&
      newTurnCount >= options.maxTurns);

  // 13. 阶段转换详情（供前端提示与报告时间线使用）
  const transition: StageTransition | null = stageTransitioned
    ? {
        turn: newTurnCount,
        from: state.currentStage,
        to: newStage,
        reason: transitionResult.reason ?? 'emotion',
        emotionVector: newEmotionVector,
      }
    : null;

  return {
    scammerReply,
    detections,
    psychologyState: newState,
    strategyId: strategy.id,
    stageTransitioned,
    riskLevel,
    susceptibility,
    defenseStrength,
    rhythm,
    isTerminal,
    transition,
    contextMemory: memoryWithReply,
  };
}
