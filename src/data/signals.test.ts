import { describe, it, expect } from 'vitest';
import { SIGNALS, ASSET_LAYER_IDS } from '@/data/signals';
import { SCENARIOS } from '@/data/scenarios';

describe('signals data integrity', () => {
  it('has exactly 10 signals', () => {
    expect(SIGNALS.length).toBe(10);
  });

  it('has exactly 3 asset-layer signals', () => {
    expect(ASSET_LAYER_IDS.length).toBe(3);
  });

  it('every signal has the four required fields', () => {
    for (const s of SIGNALS) {
      expect(typeof s.label).toBe('string');
      expect(s.label.length).toBeGreaterThan(0);
      expect(typeof s.plainMeaning).toBe('string');
      expect(s.plainMeaning.length).toBeGreaterThan(0);
      expect(typeof s.correctAction).toBe('string');
      expect(s.correctAction.length).toBeGreaterThan(0);
      expect([1, 2, 3]).toContain(s.severity);
    }
  });

  it('signal ids are all unique', () => {
    const ids = SIGNALS.map(s => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('scenarios data integrity', () => {
  // 数量随题库扩充而变，这里守的是"不要无意中漏掉/重复场景"，
  // 而不是把某个具体数字钉死成产品承诺。
  it('has exactly 14 scenarios', () => {
    expect(SCENARIOS.length).toBe(14);
  });

  it('each scenario has traceable authoritative evidence', () => {
    for (const s of SCENARIOS) {
      expect(s.evidence.fraudType.length).toBeGreaterThan(0);
      expect(s.evidence.rank.length).toBeGreaterThan(0);
      expect(s.evidence.stats.length).toBeGreaterThanOrEqual(3);
      expect(s.evidence.realCases.length).toBeGreaterThanOrEqual(2);
      expect(s.evidence.authorityTips.length).toBeGreaterThanOrEqual(3);
      for (const st of s.evidence.stats) {
        expect(st.label.length).toBeGreaterThan(0);
        expect(st.value.length).toBeGreaterThan(0);
        expect(st.source.length).toBeGreaterThan(0);
        expect(st.date).toMatch(/^\d{4}-\d{2}$/);
      }
    }
  });

  it('each scenario has exactly 5 nodes', () => {
    for (const s of SCENARIOS) {
      expect(s.nodes.length).toBe(5);
    }
  });

  it('each scenario has ≥3 redLines', () => {
    for (const s of SCENARIOS) {
      expect(s.redLines.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('each node has ≥4 fallback variants', () => {
    for (const s of SCENARIOS) {
      for (const n of s.nodes) {
        expect(n.fallbackVariants.length).toBeGreaterThanOrEqual(4);
        for (const v of n.fallbackVariants) {
          expect(typeof v).toBe('string');
          expect(v.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('total fallback variants is ≥60', () => {
    let total = 0;
    for (const s of SCENARIOS) {
      for (const n of s.nodes) {
        total += n.fallbackVariants.length;
      }
    }
    expect(total).toBeGreaterThanOrEqual(60);
  });

  it('scenario ids are all unique', () => {
    const ids = SCENARIOS.map(s => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('each scenario has a non-empty persona and opening', () => {
    for (const s of SCENARIOS) {
      expect(s.persona.length).toBeGreaterThan(0);
      expect(s.opening.length).toBeGreaterThan(0);
      expect(s.goal.length).toBeGreaterThan(0);
    }
  });

  it('every node tactics ref only valid signal ids', () => {
    const validIds = new Set(SIGNALS.map(s => s.id));
    for (const s of SCENARIOS) {
      for (const n of s.nodes) {
        for (const tid of n.tactics) {
          expect(validIds.has(tid)).toBe(true);
        }
      }
    }
  });
});
