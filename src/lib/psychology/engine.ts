// 心理引擎核心
// 整合所有模块，实现 runTurnWithPsychology 主函数。

import type {
  PsychologyState,
  PsychologyTurnResult,
  ContextMemory,
  PsychologyHistoryEntry,
} from './types';
import { createDefaultEmotionVector } from './types';
import { extractEmotionDelta } from './extractor';
import { updateEmotionVector } from './updater';
import { computeNextStage } from './stage';
import { selectStrategy } from './strategy';
import { pickDialogue } from './dialogue';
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

/**
 * 执行一轮对话，返回完整的心理引擎结果
 * 流程：提取情感 → 更新向量 → 阶段转换 → 选择策略 → 更新记忆 → 选择台词
 *       → 信号检测 → 计算派生指标 → 计算节奏 → 返回结果
 */
export async function runTurnWithPsychology(
  state: PsychologyState,
  userText: string,
  memory?: ContextMemory
): Promise<PsychologyTurnResult> {
  // 1. 提取情感变化量
  const delta = extractEmotionDelta(userText);

  // 2. 更新情感向量
  const newEmotionVector = updateEmotionVector(state.emotionVector, delta);

  // 3. 阶段转换
  const newStage = computeNextStage(state.currentStage, newEmotionVector);
  const stageTransitioned = newStage !== state.currentStage;

  // 4. 选择策略
  const strategy = selectStrategy(newStage, newEmotionVector);

  // 5. 更新上下文记忆
  const currentMemory = memory ?? createEmptyMemory();
  const newMemory = updateContextMemory(currentMemory, userText);

  // 6. 选择台词
  const scammerReply = pickDialogue(strategy, newMemory);

  // 7. 信号检测（对骗子回复做同步检测）
  const detections = detectSignalsSync(scammerReply, 'scammer');

  // 8. 计算派生指标
  const susceptibility = computeSusceptibility(newEmotionVector);
  const defenseStrength = computeDefenseStrength(newEmotionVector);
  const riskLevel = computeRiskLevel(newEmotionVector);

  // 9. 计算对话节奏
  const rhythm = computeRhythm(scammerReply);

  // 10. 更新 turnCount 和历史
  const newTurnCount = state.turnCount + 1;
  const historyEntry: PsychologyHistoryEntry = {
    turn: newTurnCount,
    stage: newStage,
    emotionVector: newEmotionVector,
    userText,
    scammerReply,
    strategyId: strategy.id,
  };

  const newState: PsychologyState = {
    emotionVector: newEmotionVector,
    currentStage: newStage,
    turnCount: newTurnCount,
    committedAmount: state.committedAmount,
    history: [...state.history, historyEntry],
  };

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
  };
}
