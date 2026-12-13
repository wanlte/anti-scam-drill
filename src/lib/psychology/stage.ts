// 心理状态驱动的阶段转换
// 根据当前阶段和情感向量计算下一阶段，支持前进和回退。

import type { CaseStageId } from '@/data/cases/types';
import type { EmotionVector } from './types';

/**
 * 阶段转换规则（按优先级排列，回退优先检查）：
 * 1. trust → contact（回退）：vigilance >= 0.8 && trust < 0.3
 * 2. pressure → trust（回退）：vigilance >= 0.7 && fear < 0.4
 * 3. contact → trust（前进）：trust >= 0.5 && vigilance < 0.6
 * 4. trust → pressure（前进）：trust >= 0.6 || (hesitation >= 0.5 && trust >= 0.4)
 * 5. pressure → request（前进）：fear >= 0.6 && vigilance < 0.5
 * 6. request → review（前进）：sunk_cost >= 0.5
 * 7. 不满足任何条件 → 保持当前阶段
 */
export function computeNextStage(
  currentStage: CaseStageId,
  emotionVector: EmotionVector
): CaseStageId {
  const { trust, fear, hesitation, vigilance, sunk_cost } = emotionVector;

  // 回退规则（优先检查）
  // Rule 1: trust → contact
  if (currentStage === 'trust' && vigilance >= 0.8 && trust < 0.3) {
    return 'contact';
  }
  // Rule 2: pressure → trust
  if (currentStage === 'pressure' && vigilance >= 0.7 && fear < 0.4) {
    return 'trust';
  }

  // 前进规则
  // Rule 3: contact → trust
  if (currentStage === 'contact' && trust >= 0.5 && vigilance < 0.6) {
    return 'trust';
  }
  // Rule 4: trust → pressure
  if (
    currentStage === 'trust' &&
    (trust >= 0.6 || (hesitation >= 0.5 && trust >= 0.4))
  ) {
    return 'pressure';
  }
  // Rule 5: pressure → request
  if (currentStage === 'pressure' && fear >= 0.6 && vigilance < 0.5) {
    return 'request';
  }
  // Rule 6: request → review
  if (currentStage === 'request' && sunk_cost >= 0.5) {
    return 'review';
  }

  // Rule 7: 保持当前阶段
  return currentStage;
}
