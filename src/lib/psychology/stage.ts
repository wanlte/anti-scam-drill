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
 *
 * @param stageTurns 已在当前阶段停留的轮数（含本轮之前）
 * @param recentRollbacks 最近若干轮内发生过的回退次数，用于抑制来回横跳
 */
export function computeStageTransition(
  currentStage: CaseStageId,
  emotionVector: EmotionVector,
  stageTurns: number = 0,
  recentRollbacks: number = 0,
): { stage: CaseStageId; reason: StageTransitionReason | null } {
  const { trust, fear, hesitation, vigilance, sunk_cost } = emotionVector;

  // ===== 回退规则（优先检查）=====
  //
  // 三条硬约束：
  //
  // 1. 用户已经把钱转出去了，剧本就不会倒回去重新"建立信任"。
  //    真实的骗子拿到钱只会更紧地抓住（催补款、编解冻），不可能退回闲聊阶段——
  //    退回去等于把已经上钩的鱼放掉。
  //
  // 2. 不能连续回退。用户一直质疑时，若每轮都触发回退，阶段会在
  //    contact↔trust 之间来回横跳，看起来像系统抖动而不是人在应对。
  //    真实骗子被质疑两次后只会稳住或加码，不会一路退到底。
  //
  // 3. 绝不退回 contact。contact 是"电话刚接通"那一幕，台词全是
  //    "您好，这里是星辰商城售后"这类自我介绍。真人在聊了十几轮之后
  //    不会重新开场一次——那不是骗子被质疑，那是电话重播。
  //    被识破时骗子的真实反应是留在原处换个说法稳住（由 trust_emotional 承接），
  //    或者干脆挂断（由 maxTurns 收场），不会回到"自我介绍"。
  //    因此回退只保留 pressure → trust 这一格：施压受挫就退回套近乎，符合话术逻辑。
  const ALREADY_INVESTED = sunk_cost >= 0.3;
  const canRollback = !ALREADY_INVESTED && recentRollbacks < 1;

  // Rule 1: pressure → trust
  if (canRollback && currentStage === 'pressure' && vigilance >= 0.7 && fear < 0.4) {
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
  //
  // 但兜底不能无视警觉。早期版本只按轮数硬推，于是出现这种循环：
  // contact 待满 2 轮 → 推进到 trust → 用户警觉太高 → 又被打回 contact → 再待 2 轮……
  // 用户看到的是阶段指示器每两轮跳一次，而骗子每两幕重演一遍开头。
  //
  // 真实剧本：用户已经明摆着不信（高警觉 + 低信任）时，骗子不会再硬往下演，
  // 而是留在当前幕里换说法、软化、试探。这时对话靠 maxTurns 收场，
  // 这也正是"用户成功防住"的样子——不该由系统代为推进。
  const userIsGuarded = vigilance >= 0.8 && trust < 0.3;
  const limit = STAGE_TURN_LIMITS[currentStage];
  if (limit !== undefined && stageTurns >= limit && !userIsGuarded) {
    if (currentStage === 'contact') return { stage: 'trust', reason: 'turn' };
    if (currentStage === 'trust') return { stage: 'pressure', reason: 'turn' };
    if (currentStage === 'pressure') return { stage: 'request', reason: 'turn' };
    if (currentStage === 'request') return { stage: 'review', reason: 'turn' };
  }

  // Rule 8: 保持当前阶段
  return { stage: currentStage, reason: null };
}
