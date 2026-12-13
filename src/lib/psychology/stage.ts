// 心理状态驱动的阶段转换
// 根据当前阶段和情感向量计算下一阶段，支持前进和回退。
// 兜底：真实骗子不会无限等待，长时间谈不下来会按剧本升级施压，
// 因此当情感判断失效（用户一直配合但不表达情绪/金额）时按轮次推进。

import type { CaseStageId } from '@/data/cases/types';
import type { EmotionVector, StageTransitionReason } from './types';

/** 各阶段停留多少轮后强制推进 */
const STAGE_TURN_LIMITS: Partial<Record<CaseStageId, number>> = {
  contact: 2,
  trust: 2,
  pressure: 3,
  request: 2,
};

/**
 * 阶段转换规则（按优先级排列）：
 * 1. trust → contact（回退）：vigilance >= 0.8 && trust < 0.3
 * 2. pressure → trust（回退）：vigilance >= 0.7 && fear < 0.4
 * 3. contact → trust（前进）：trust >= 0.5 && vigilance < 0.6
 * 4. trust → pressure（前进）：trust >= 0.6 || (hesitation >= 0.5 && trust >= 0.4)
 * 5. pressure → request（前进）：fear >= 0.6 && vigilance < 0.5
 * 6. request → review（前进）：sunk_cost >= 0.5
 * 7. 轮次兜底推进：contact>=2→trust, trust>=2→pressure,
 *    pressure>=3→request, request>=2→review
 * 8. 不满足任何条件 → 保持当前阶段
 *
 * @param stageTurns 已在当前阶段停留的轮数（不含本轮）
 */
export function computeNextStage(
  currentStage: CaseStageId,
  emotionVector: EmotionVector,
  stageTurns: number = 0
): CaseStageId {
  return computeStageTransition(currentStage, emotionVector, stageTurns).stage;
}

/**
 * 与 computeNextStage 同规则，但同时给出"为什么变"。
 * 报告页需要把阶段变化翻译成人话（情绪到位 / 拖太久 / 警觉回退），
 * 只拿到目标阶段是解释不了原因的。
 */
export function computeStageTransition(
  currentStage: CaseStageId,
  emotionVector: EmotionVector,
  stageTurns: number = 0,
): { stage: CaseStageId; reason: StageTransitionReason | null } {
  const { trust, fear, hesitation, vigilance, sunk_cost } = emotionVector;

  // ===== 回退规则（优先检查）=====
  // Rule 1: trust → contact
  if (currentStage === 'trust' && vigilance >= 0.8 && trust < 0.3) {
    return { stage: 'contact', reason: 'rollback' };
  }
  // Rule 2: pressure → trust
  if (currentStage === 'pressure' && vigilance >= 0.7 && fear < 0.4) {
    return { stage: 'trust', reason: 'rollback' };
  }

  // ===== 前进规则（情绪驱动）=====
  // Rule 3: contact → trust
  if (currentStage === 'contact' && trust >= 0.5 && vigilance < 0.6) {
    return { stage: 'trust', reason: 'emotion' };
  }
  // Rule 4: trust → pressure
  if (
    currentStage === 'trust' &&
    (trust >= 0.6 || (hesitation >= 0.5 && trust >= 0.4))
  ) {
    return { stage: 'pressure', reason: 'emotion' };
  }
  // Rule 5: pressure → request
  if (currentStage === 'pressure' && fear >= 0.6 && vigilance < 0.5) {
    return { stage: 'request', reason: 'emotion' };
  }
  // Rule 6: request → review
  if (currentStage === 'request' && sunk_cost >= 0.5) {
    return { stage: 'review', reason: 'emotion' };
  }

  // ===== 轮次兜底推进（情绪没给信号，剧本照样往前走）=====
  const limit = STAGE_TURN_LIMITS[currentStage];
  if (limit !== undefined && stageTurns >= limit) {
    if (currentStage === 'contact') return { stage: 'trust', reason: 'turn' };
    if (currentStage === 'trust') return { stage: 'pressure', reason: 'turn' };
    if (currentStage === 'pressure') return { stage: 'request', reason: 'turn' };
    if (currentStage === 'request') return { stage: 'review', reason: 'turn' };
  }

  // Rule 8: 保持当前阶段
  return { stage: currentStage, reason: null };
}
