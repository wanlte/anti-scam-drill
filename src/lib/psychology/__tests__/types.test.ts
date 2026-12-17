import { describe, it, expect } from 'vitest';
import {
  clamp,
  createDefaultEmotionVector,
  isEmotionVector,
} from '../types';
import type { EmotionVector } from '../types';

describe('clamp', () => {
  it('将值限制在 [min, max] 范围内', () => {
    expect(clamp(0.5, 0, 1)).toBe(0.5);
    expect(clamp(-0.3, 0, 1)).toBe(0);
    expect(clamp(1.5, 0, 1)).toBe(1);
    expect(clamp(0, 0, 1)).toBe(0);
    expect(clamp(1, 0, 1)).toBe(1);
  });
});

describe('createDefaultEmotionVector', () => {
  it('返回合理的初始情感向量', () => {
    const ev = createDefaultEmotionVector();
    expect(ev.trust).toBeGreaterThanOrEqual(0);
    expect(ev.trust).toBeLessThanOrEqual(1);
    expect(ev.fear).toBeGreaterThanOrEqual(0);
    expect(ev.fear).toBeLessThanOrEqual(1);
    expect(ev.hesitation).toBeGreaterThanOrEqual(0);
    expect(ev.hesitation).toBeLessThanOrEqual(1);
    expect(ev.vigilance).toBeGreaterThanOrEqual(0);
    expect(ev.vigilance).toBeLessThanOrEqual(1);
    expect(ev.sunk_cost).toBe(0);
  });

  it('初始状态：低信任、低恐惧、中等警觉', () => {
    const ev = createDefaultEmotionVector();
    expect(ev.trust).toBeLessThan(0.5);
    expect(ev.vigilance).toBeGreaterThanOrEqual(0.3);
  });
});

describe('isEmotionVector', () => {
  it('对合法向量返回 true', () => {
    const ev: EmotionVector = { trust: 0.5, fear: 0.3, hesitation: 0.2, vigilance: 0.4, sunk_cost: 0.1 };
    expect(isEmotionVector(ev)).toBe(true);
  });

  it('对缺失字段返回 false', () => {
    expect(isEmotionVector({ trust: 0.5 } as unknown as EmotionVector)).toBe(false);
    expect(isEmotionVector(null)).toBe(false);
    expect(isEmotionVector(undefined)).toBe(false);
  });

  it('对超出范围的值返回 false', () => {
    expect(isEmotionVector({ trust: 1.5, fear: 0.3, hesitation: 0.2, vigilance: 0.4, sunk_cost: 0.1 })).toBe(false);
  });
});
