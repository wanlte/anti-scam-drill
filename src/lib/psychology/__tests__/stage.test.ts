import { describe, it, expect } from 'vitest';
import { computeNextStage } from '../stage';
import type { EmotionVector } from '../types';

function makeEV(overrides: Partial<EmotionVector>): EmotionVector {
  return {
    trust: 0.5,
    fear: 0.3,
    hesitation: 0.3,
    vigilance: 0.4,
    sunk_cost: 0.2,
    ...overrides,
  };
}

describe('computeNextStage', () => {
  it('contact → trust：trust=0.6, vigilance=0.3', () => {
    const ev = makeEV({ trust: 0.6, vigilance: 0.3 });
    expect(computeNextStage('contact', ev)).toBe('trust');
  });

  it('contact 不转换：trust=0.6, vigilance=0.7（警觉过高）', () => {
    const ev = makeEV({ trust: 0.6, vigilance: 0.7 });
    expect(computeNextStage('contact', ev)).toBe('contact');
  });

  it('trust → pressure：trust=0.7', () => {
    const ev = makeEV({ trust: 0.7 });
    expect(computeNextStage('trust', ev)).toBe('pressure');
  });

  it('pressure → request：fear=0.7, vigilance=0.3', () => {
    const ev = makeEV({ fear: 0.7, vigilance: 0.3 });
    expect(computeNextStage('pressure', ev)).toBe('request');
  });

  it('request → review：sunk_cost=0.6', () => {
    const ev = makeEV({ sunk_cost: 0.6 });
    expect(computeNextStage('request', ev)).toBe('review');
  });

  it('trust → contact（回退）：vigilance=0.9, trust=0.2', () => {
    const ev = makeEV({ vigilance: 0.9, trust: 0.2 });
    expect(computeNextStage('trust', ev)).toBe('contact');
  });

  it('pressure → trust（回退）：vigilance=0.8, fear=0.2', () => {
    const ev = makeEV({ vigilance: 0.8, fear: 0.2 });
    expect(computeNextStage('pressure', ev)).toBe('trust');
  });

  it('不满足条件时保持当前阶段', () => {
    const ev = makeEV({ trust: 0.3, fear: 0.2, vigilance: 0.4, hesitation: 0.2, sunk_cost: 0.1 });
    expect(computeNextStage('contact', ev)).toBe('contact');
    expect(computeNextStage('trust', ev)).toBe('trust');
    expect(computeNextStage('pressure', ev)).toBe('pressure');
    expect(computeNextStage('request', ev)).toBe('request');
    expect(computeNextStage('review', ev)).toBe('review');
  });
});
