// 引擎适配器
// 将 PsychologyTurnResult 转换为旧的 TurnResult 格式，使新引擎可以无缝替换旧引擎。

import type { PsychologyTurnResult } from './types';
import type { TurnResult } from '@/lib/types';
import { mapEmotionToIntent } from './intentCompat';
import { assessDefense } from '@/lib/engine/defense';

/**
 * 将新引擎的 PsychologyTurnResult 转换为旧的 TurnResult 格式
 * @param psychResult 新引擎的输出
 * @param lastUserText 用户本轮的输入文本（用于防守评估）
 */
export function toLegacyTurnResult(
  psychResult: PsychologyTurnResult,
  lastUserText: string,
): TurnResult {
  const { psychologyState } = psychResult;
  const { emotionVector, currentStage, turnCount } = psychologyState;

  // intent: 通过 mapEmotionToIntent 转换
  const intent = mapEmotionToIntent(emotionVector);

  // nextNodeIndex: 用 turnCount 近似
  const nextNodeIndex = turnCount;

  // isTerminal: review 阶段 + 高沉没成本
  const isTerminal = currentStage === 'review' && emotionVector.sunk_cost >= 0.8;

  // defense: 调用 assessDefense 评估
  const defenseAssessment = assessDefense(lastUserText);

  return {
    scammerReply: psychResult.scammerReply,
    detections: psychResult.detections,
    nextNodeIndex,
    isTerminal,
    intent,
    defense: {
      kind: defenseAssessment.kind,
      label: defenseAssessment.label,
      quality: defenseAssessment.quality,
      feedback: defenseAssessment.feedback,
    },
    stage: currentStage,
  };
}
