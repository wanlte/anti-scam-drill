import { describe, it, expect } from 'vitest';
import { SCAM_STRATEGIES, selectStrategy } from '../strategy';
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

describe('SCAM_STRATEGIES', () => {
  it('至少 10 个策略', () => {
    expect(SCAM_STRATEGIES.length).toBeGreaterThanOrEqual(10);
  });

  it('每个策略有 id、label、templates、condition', () => {
    for (const strategy of SCAM_STRATEGIES) {
      expect(strategy).toHaveProperty('id');
      expect(strategy).toHaveProperty('label');
      expect(strategy).toHaveProperty('templates');
      expect(strategy).toHaveProperty('condition');
      expect(typeof strategy.id).toBe('string');
      expect(typeof strategy.label).toBe('string');
      expect(Array.isArray(strategy.templates)).toBe(true);
      expect(typeof strategy.condition).toBe('function');
    }
  });

  it('包含挽回策略 recovery_fake_concession 和 recovery_counterattack', () => {
    const ids = SCAM_STRATEGIES.map((s) => s.id);
    expect(ids).toContain('recovery_fake_concession');
    expect(ids).toContain('recovery_counterattack');
  });
});

describe('selectStrategy', () => {
  it('contact + 低警觉 → 温和开场', () => {
    const ev = makeEV({ vigilance: 0.3 });
    const strategy = selectStrategy('contact', ev);
    expect(strategy.id).toBe('contact_gentle');
  });

  it('高警觉 + 低信任 → 挽回策略', () => {
    const ev = makeEV({ vigilance: 0.9, trust: 0.2 });
    const strategy = selectStrategy('trust', ev);
    expect(['recovery_fake_concession', 'recovery_counterattack']).toContain(strategy.id);
  });
});
