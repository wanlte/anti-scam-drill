import type { EmotionVector } from './types';

/**
 * 计算易受骗指数
 * 公式：(trust * 0.3 + fear * 0.2 + hesitation * 0.2 + sunk_cost * 0.3) * (1 - vigilance * 0.5)
 */
export function computeSusceptibility(ev: EmotionVector): number {
  const base = ev.trust * 0.3 + ev.fear * 0.2 + ev.hesitation * 0.2 + ev.sunk_cost * 0.3;
  const vigilanceFactor = 1 - ev.vigilance * 0.5;
  return base * vigilanceFactor;
}

/**
 * 计算防御强度
 * 公式：vigilance * 0.5 + (1 - trust) * 0.3 + (1 - fear) * 0.2
 */
export function computeDefenseStrength(ev: EmotionVector): number {
  return ev.vigilance * 0.5 + (1 - ev.trust) * 0.3 + (1 - ev.fear) * 0.2;
}

/**
 * 计算风险等级
 * 基于 susceptibility 阈值：< 0.2 → safe, < 0.4 → warning, < 0.6 → danger, >= 0.6 → critical
 */
export function computeRiskLevel(ev: EmotionVector): 'safe' | 'warning' | 'danger' | 'critical' {
  const susceptibility = computeSusceptibility(ev);
  if (susceptibility < 0.2) return 'safe';
  if (susceptibility < 0.4) return 'warning';
  if (susceptibility < 0.6) return 'danger';
  return 'critical';
}
