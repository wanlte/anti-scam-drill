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
import { createEmptyMemory, updateContextMemory } from './contextMemory';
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

  // 3. 阶段转换（带轮次兜底）
  const stageTurns = trailingStageTurns(state.history, state.currentStage);
  const transitionResult = computeStageTransition(
    state.currentStage,
    newEmotionVector,
    stageTurns,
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
  });

  // 8. 信号检测（对骗子回复做同步检测）
  const detections = detectSignalsSync(scammerReply, 'scammer');

  // 9. 计算派生指标
  const susceptibility = computeSusceptibility(newEmotionVector);
  const defenseStrength = computeDefenseStrength(newEmotionVector);
  const riskLevel = computeRiskLevel(newEmotionVector);

  // 10. 计算对话节奏
  const rhythm = computeRhythm(scammerReply);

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
  };
}
