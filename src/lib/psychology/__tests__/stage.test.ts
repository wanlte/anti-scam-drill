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

  it('trust 阶段高警觉也不退回 contact（聊天到第 N 轮不可能重新自我介绍）', () => {
    const ev = makeEV({ vigilance: 0.9, trust: 0.2 });
    expect(computeNextStage('trust', ev)).toBe('trust');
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

  // ===== 轮次兜底推进 =====

  it('轮次兜底：contact 停留 2 轮且信任不足 → trust', () => {
    const ev = makeEV({ trust: 0.2, vigilance: 0.3 });
    expect(computeNextStage('contact', ev, 2)).toBe('trust');
  });

  it('轮次兜底：pressure 停留 3 轮且无恐惧 → request', () => {
    // vigilance < 0.7 避免触发回退规则
    const ev = makeEV({ fear: 0.2, vigilance: 0.4 });
    expect(computeNextStage('pressure', ev, 3)).toBe('request');
  });

  it('轮次兜底：request 停留 2 轮且无沉没成本 → review', () => {
    const ev = makeEV({ sunk_cost: 0.1 });
    expect(computeNextStage('request', ev, 2)).toBe('review');
  });

  it('回退优先于兜底：pressure 高警觉 + 低恐惧，即使停留 5 轮也回退到 trust', () => {
    const ev = makeEV({ vigilance: 0.9, fear: 0.2 });
    expect(computeNextStage('pressure', ev, 0)).toBe('trust');
    expect(computeNextStage('pressure', ev, 5)).toBe('trust');
  });

  it('警觉极高时轮次兜底不硬推（否则会与回退形成每两轮一次的开场重播）', () => {
    // 高警觉 + 低信任 = 用户明显不信，剧本不该继续往下演
    const ev = makeEV({ vigilance: 0.9, trust: 0.2 });
    expect(computeNextStage('contact', ev, 5)).toBe('contact');
  });
});
