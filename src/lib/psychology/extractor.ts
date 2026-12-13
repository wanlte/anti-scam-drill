import type { EmotionDelta } from './types';
import { clamp } from './types';

/**
 * 从用户文本中提取情感变化量
 * 基于关键词匹配和权重累加
 */
export function extractEmotionDelta(text: string): EmotionDelta {
  const delta: EmotionDelta = {};

  if (!text.trim()) {
    return delta;
  }

  // 信任维度
  let trustScore = 0;
  if (/相信|信任|放心/.test(text)) trustScore += 0.3;
  if (/好的|行|没问题/.test(text)) trustScore += 0.15;
  if (/怀疑|不信|假的|骗/.test(text)) trustScore -= 0.4;
  if (trustScore !== 0) delta.trust = clamp(trustScore, -1, 1);

  // 恐惧维度
  let fearScore = 0;
  // 先检查冷静词（优先级更高）
  const isCalm = /冷静|别急|慢慢来|不着急/.test(text);
  // 恐惧词：排除"别急"中的"急"
  if (/怎么办|来不及|出事了|急死了|完了|害怕|紧急|焦虑/.test(text)) fearScore += 0.4;
  if (isCalm) fearScore -= 0.3;
  if (fearScore !== 0) delta.fear = clamp(fearScore, -1, 1);

  // 犹豫维度
  let hesitationScore = 0;
  if (/想想|考虑|不确定|犹豫|再说/.test(text)) hesitationScore += 0.3;
  if (/好的|行|没问题|可以/.test(text)) hesitationScore -= 0.2;
  if (hesitationScore !== 0) delta.hesitation = clamp(hesitationScore, -1, 1);

  // 警觉维度
  let vigilanceScore = 0;
  if (/核实|确认|凭什么|真的吗|怀疑|查一下/.test(text)) vigilanceScore += 0.4;
  if (vigilanceScore !== 0) delta.vigilance = clamp(vigilanceScore, -1, 1);

  // 沉没成本维度
  let sunkCostScore = 0;
  if (/已经转了|已经付了|已经投了/.test(text)) {
    sunkCostScore += 0.3;
  }
  const amountMatch = text.match(/(\d+)\s*(元|块|万)/);
  if (amountMatch) {
    const amount = parseInt(amountMatch[1]);
    const unit = amountMatch[2];
    const normalizedAmount = unit === '万' ? amount * 10000 : amount;
    sunkCostScore += Math.min(normalizedAmount / 10000, 0.5);
  }
  if (sunkCostScore !== 0) delta.sunk_cost = clamp(sunkCostScore, 0, 1);

  return delta;
}
