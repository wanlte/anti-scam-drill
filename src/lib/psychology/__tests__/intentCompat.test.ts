import { describe, it, expect } from 'vitest';
import { mapEmotionToIntent } from '../intentCompat';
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

describe('mapEmotionToIntent', () => {
  it('高警觉 + 低信任 → hangup', () => {
    const ev = makeEV({ vigilance: 0.9, trust: 0.2 });
    expect(mapEmotionToIntent(ev)).toBe('hangup');
  });

  it('高恐惧 + 高警觉 → help', () => {
    const ev = makeEV({ fear: 0.8, vigilance: 0.7 });
    expect(mapEmotionToIntent(ev)).toBe('help');
  });

  it('高犹豫 → defensive', () => {
    const ev = makeEV({ hesitation: 0.7 });
    expect(mapEmotionToIntent(ev)).toBe('defensive');
  });

  it('默认 → normal', () => {
    const ev = makeEV({ trust: 0.6, fear: 0.2, hesitation: 0.2, vigilance: 0.3 });
    expect(mapEmotionToIntent(ev)).toBe('normal');
  });
});
