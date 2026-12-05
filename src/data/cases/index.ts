import groupA from './group-a.json';
import groupB from './group-b.json';
import groupC from './group-c.json';
import { analyzeCase } from './analysis';
import type { EvidenceCase, RawCase } from './types';

// 34 条案件均来自公开通报；JSON 保留原始字段，分析层单独标注为"结构分析"。
const rawCases = [...groupA, ...groupB, ...groupC] as RawCase[];

export const EVIDENCE_CASES: EvidenceCase[] = rawCases.map((raw, index) => ({
  ...raw,
  id: `real-case-${String(index + 1).padStart(2, '0')}`,
  analysis: analyzeCase(raw),
}));

export const CASE_TOTAL = EVIDENCE_CASES.length;

export const CASE_FAMILIES = Array.from(
  new Map(
    EVIDENCE_CASES.map(c => [c.analysis.family, c.analysis.familyLabel]),
  ).entries(),
).map(([id, label]) => ({ id, label }));

export function getEvidenceCase(id: string): EvidenceCase | undefined {
  return EVIDENCE_CASES.find(c => c.id === id);
}

export function getCasesByFamily(family: string): EvidenceCase[] {
  return EVIDENCE_CASES.filter(c => c.analysis.family === family);
}

// 为演练/反转挑选与当前诈骗类型最接近的真实案例，只用于报告复盘和关卡画像。
export function getRelatedCases(family: string, limit = 3): EvidenceCase[] {
  return getCasesByFamily(family).slice(0, limit);
}

export function getFamilyAnalysis(family: string) {
  return EVIDENCE_CASES.find(c => c.analysis.family === family)?.analysis;
}

export type { EvidenceCase, RawCase, CaseAnalysis } from './types';
