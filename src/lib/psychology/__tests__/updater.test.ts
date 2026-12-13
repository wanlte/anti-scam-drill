import { describe, it, expect } from 'vitest';
import { updateEmotionVector } from '../updater';
import {
  computeSusceptibility,
  computeDefenseStrength,
  computeRiskLevel,
} from '../utils';
import type { EmotionVector } from '../types';

const base: EmotionVector = {
  trust: 0.5,
  fear: 0.3,
  hesitation: 0.4,
  vigilance: 0.5,
  sunk_cost: 0.1,
};

describe('updateEmotionVector', () => {
  it('正 delta 增加对应维度', () => {
    const result = updateEmotionVector(base, { trust: +0.2 });
    expect(result.trust).toBeCloseTo(0.7);
  });

  it('负 delta 降低对应维度', () => {
    const result = updateEmotionVector(base, { trust: -0.3 });
    expect(result.trust).toBeCloseTo(0.2);
  });

  it('结果 clamp 在 [0, 1]', () => {
    const result = updateEmotionVector(base, { trust: +0.8 });
    expect(result.trust).toBe(1);
    const result2 = updateEmotionVector(base, { trust: -0.9 });
    expect(result2.trust).toBe(0);
  });

  it('未指定的维度不变', () => {
    const result = updateEmotionVector(base, { trust: +0.1 });
    expect(result.fear).toBe(base.fear);
    expect(result.hesitation).toBe(base.hesitation);
    expect(result.vigilance).toBe(base.vigilance);
    expect(result.sunk_cost).toBe(base.sunk_cost);
  });

  it('不修改原对象', () => {
    const original = { ...base };
    updateEmotionVector(base, { trust: +0.5 });
    expect(base.trust).toBe(original.trust);
  });
});

describe('computeSusceptibility', () => {
  it('高信任 + 高恐惧 → 高易受骗', () => {
    const ev: EmotionVector = { trust: 0.8, fear: 0.7, hesitation: 0.5, vigilance: 0.1, sunk_cost: 0.3 };
    expect(computeSusceptibility(ev)).toBeGreaterThan(0.5);
  });

  it('高警觉 + 低信任 → 低易受骗', () => {
    const ev: EmotionVector = { trust: 0.1, fear: 0.2, hesitation: 0.1, vigilance: 0.9, sunk_cost: 0.0 };
    expect(computeSusceptibility(ev)).toBeLessThan(0.3);
  });

  it('高警觉降低 susceptibility', () => {
    const lowVigilance: EmotionVector = { trust: 0.6, fear: 0.5, hesitation: 0.3, vigilance: 0.2, sunk_cost: 0.2 };
    const highVigilance: EmotionVector = { trust: 0.6, fear: 0.5, hesitation: 0.3, vigilance: 0.8, sunk_cost: 0.2 };
    expect(computeSusceptibility(highVigilance)).toBeLessThan(computeSusceptibility(lowVigilance));
  });
});

describe('computeDefenseStrength', () => {
  it('高警觉 → 高防线', () => {
    const ev: EmotionVector = { trust: 0.1, fear: 0.2, hesitation: 0.1, vigilance: 0.9, sunk_cost: 0.0 };
    expect(computeDefenseStrength(ev)).toBeGreaterThan(0.6);
  });

  it('高信任 + 低警觉 → 低防线', () => {
    const ev: EmotionVector = { trust: 0.8, fear: 0.1, hesitation: 0.1, vigilance: 0.1, sunk_cost: 0.0 };
    expect(computeDefenseStrength(ev)).toBeLessThan(0.3);
  });
});

describe('computeRiskLevel', () => {
  it('低易受骗 → safe', () => {
    const ev: EmotionVector = { trust: 0.1, fear: 0.1, hesitation: 0.1, vigilance: 0.9, sunk_cost: 0.0 };
    expect(computeRiskLevel(ev)).toBe('safe');
  });

  it('高信任 + 高恐惧 → danger 或 critical', () => {
    const ev: EmotionVector = { trust: 0.8, fear: 0.8, hesitation: 0.6, vigilance: 0.1, sunk_cost: 0.5 };
    const level = computeRiskLevel(ev);
    expect(['danger', 'critical']).toContain(level);
  });

  it('四个阈值边界', () => {
    // safe: susceptibility < 0.2
    const safeEv: EmotionVector = { trust: 0.0, fear: 0.0, hesitation: 0.0, vigilance: 1.0, sunk_cost: 0.0 };
    expect(computeRiskLevel(safeEv)).toBe('safe');

    // critical: susceptibility >= 0.6
    const criticalEv: EmotionVector = { trust: 1.0, fear: 1.0, hesitation: 1.0, vigilance: 0.0, sunk_cost: 1.0 };
    expect(computeRiskLevel(criticalEv)).toBe('critical');
  });
});
