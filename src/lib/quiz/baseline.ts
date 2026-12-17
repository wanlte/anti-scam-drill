import { IDENTIFICATION_QUESTION_IDS } from '@/data/identificationQuestions';
import type { SjtResult } from '@/lib/types';

// 有效基线判定：旧版 SJT 前测与新版识别题前测不能混算，
// 故以「pre 记录中命中新题库的题数占比 >= 0.5」作为派生判据（不写存储、不改历史数据）。

export const VALID_BASELINE_HIT_RATIO = 0.5;

export function isValidBaseline(result: SjtResult | null | undefined): boolean {
  if (!result || result.phase !== 'pre') return false;
  const ids = Array.isArray(result.questionIds) ? result.questionIds : [];
  if (ids.length === 0) return false;
  const hits = ids.filter(id => IDENTIFICATION_QUESTION_IDS.has(id)).length;
  return hits / ids.length >= VALID_BASELINE_HIT_RATIO;
}

/** 取最近一条仍与新题库可比的前测；无则返回 null，封面保持未启封态。 */
export function findValidBaseline(results: readonly SjtResult[]): SjtResult | null {
  return results.find(isValidBaseline) ?? null;
}
