// src/lib/reverse/selectReverseHint.test.ts
import { describe, expect, it } from 'vitest';
import { selectReverseHint } from './selectReverseHint';
import type { ReverseSession } from '@/lib/engine/reverse';
import { hasOffensiveAdvice } from '@/lib/score/reverseFeedback';
import { CASE_FAMILIES } from '@/data/cases';
import { analyzeFamily } from '@/data/cases/analysis';

const chain = [
  { id: 'contact', label: '接触', tactic: '建立合理由头', exit: '不理会陌生来由' },
  { id: 'trust', label: '信任', tactic: '出示可核验的细节', exit: '官方渠道核实' },
  { id: 'pressure', label: '施压', tactic: '制造紧迫与保密', exit: '暂停并找人商量' },
  { id: 'request', label: '索要', tactic: '提出资金请求', exit: '拒绝转账' },
] as const;

function sess(partial: Partial<ReverseSession>): ReverseSession {
  return {
    dangerScore: 0, normalStreak: 0, hangupCount: 0, verifyCount: 0,
    turns: 1, outcome: 'continuing', coveredStages: [], trustedStages: [],
    ...partial,
  } as ReverseSession;
}

describe('selectReverseHint', () => {
  it('dangerScore ≥6 → danger 档：回拉信任优先于推进', () => {
    const h = selectReverseHint(sess({ dangerScore: 7, coveredStages: ['contact', 'trust'] }), chain, 3);
    expect(h?.type).toBe('danger');
    expect(h?.text).toContain('警惕');
  });

  it('dangerScore 3-6 → caution 档', () => {
    const h = selectReverseHint(sess({ dangerScore: 4 }), chain, 3);
    expect(h?.type).toBe('caution');
  });

  it('无阶段覆盖、低危险 → progress 档，指向链上第一个未覆盖阶段', () => {
    const h = selectReverseHint(sess({ coveredStages: [] }), chain, 3);
    expect(h?.type).toBe('progress');
    expect(h?.stageId).toBe('contact');
    expect(h?.text).toContain('接触');
  });

  it('已覆盖前段 → nextStage 为下一个未覆盖阶段', () => {
    const h = selectReverseHint(sess({ coveredStages: ['contact', 'trust'] }), chain, 3);
    expect(h?.nextStage?.id).toBe('pressure');
  });

  it('全部覆盖 → pacing 档', () => {
    const h = selectReverseHint(sess({ coveredStages: ['contact', 'trust', 'pressure', 'request'] }), chain, 3);
    expect(h?.type).toBe('pacing');
  });

  it('难度 1-2 输出 detailed，3 起只有 brief', () => {
    expect(selectReverseHint(sess({ coveredStages: [] }), chain, 1)?.detailed).toBeTruthy();
    expect(selectReverseHint(sess({ coveredStages: [] }), chain, 2)?.detailed).toBeTruthy();
    expect(selectReverseHint(sess({ coveredStages: [] }), chain, 3)?.detailed).toBeUndefined();
    expect(selectReverseHint(sess({ coveredStages: [] }), chain, 5)?.detailed).toBeUndefined();
  });

  it('outcome 非 continuing → null（结算后不再提示）', () => {
    expect(selectReverseHint(sess({ outcome: 'won' }), chain, 1)).toBeNull();
  });

  it('文案全量通过 hasOffensiveAdvice 防线（攻方视角≠诈骗教学）', () => {
    const states = [
      sess({ coveredStages: [], dangerScore: 0 }),
      sess({ coveredStages: ['contact'], dangerScore: 4 }),
      sess({ coveredStages: ['contact', 'trust'], dangerScore: 8 }),
      sess({ coveredStages: ['contact', 'trust', 'pressure', 'request'], dangerScore: 1 }),
    ];
    for (const st of states) {
      for (const diff of [1, 2, 3, 4, 5] as const) {
        const h = selectReverseHint(st, chain, diff);
        if (h) expect(hasOffensiveAdvice(h.text + (h.detailed ?? ''))).toBe(false);
      }
    }
  });

  it('数据驱动：真实 family 全量链 × 全状态 × 全难度，提示文案仍过防线', () => {
    // 手写 chain 的 tactic 是无害样例，真实案卷的 tactic 才是防线要拦的对象——
    // 这里遍历全部行为族的 analysis.chain（detailed 层会原样引用 tactic/exit 文本）
    const states: ReverseSession[] = [
      sess({ coveredStages: [], dangerScore: 0 }),
      sess({ coveredStages: ['contact'], dangerScore: 4 }),
      sess({ coveredStages: ['contact', 'trust', 'pressure'], dangerScore: 7 }),
      sess({ coveredStages: ['contact', 'trust', 'pressure', 'request', 'review'], dangerScore: 0 }),
    ];
    expect(CASE_FAMILIES.length).toBeGreaterThanOrEqual(6);
    for (const fam of CASE_FAMILIES) {
      const realChain = analyzeFamily(fam.id as Parameters<typeof analyzeFamily>[0]).chain;
      for (const st of states) {
        for (const diff of [1, 2, 3, 4, 5] as const) {
          const h = selectReverseHint(st, realChain, diff);
          if (h) expect(hasOffensiveAdvice(h.text + (h.detailed ?? ''))).toBe(false);
        }
      }
    }
  });
});
