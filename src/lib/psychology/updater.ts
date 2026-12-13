import type { EmotionVector, EmotionDelta } from './types';
import { clamp } from './types';

/**
 * 将情感变化量应用到当前情感向量，返回新的情感向量
 * 不修改原对象
 */
export function updateEmotionVector(
  current: EmotionVector,
  delta: EmotionDelta
): EmotionVector {
  return {
    trust: clamp(current.trust + (delta.trust ?? 0), 0, 1),
    fear: clamp(current.fear + (delta.fear ?? 0), 0, 1),
    hesitation: clamp(current.hesitation + (delta.hesitation ?? 0), 0, 1),
    vigilance: clamp(current.vigilance + (delta.vigilance ?? 0), 0, 1),
    sunk_cost: clamp(current.sunk_cost + (delta.sunk_cost ?? 0), 0, 1),
  };
}
