import { describe, it, expect } from 'vitest';
import { getDifficultyTrustBias } from '@/lib/engine/reverse';
import type { DifficultyLevel } from '@/lib/gamification/difficulty';

/**
 * 回归测试：难度信任偏差的方向。
 *
 * 玩家扮演骗子，胜利 = 骗到普通人（普通人保持低警觉）。
 * 因此低难度必须让普通人更迟钝（adjustedScore 被压低），高难度更警觉（adjustedScore 抬高）。
 * 曾经因 `(difficulty - 3)` 写反而导致"新手更难、大师更易"，本测试锁定正确方向。
 */
describe('getDifficultyTrustBias 难度方向', () => {
  it('中间难度（3）不产生偏差', () => {
    expect(getDifficultyTrustBias(3)).toBe(0);
  });

  it('低难度返回正值（降低 adjustedScore → 普通人迟钝）', () => {
    expect(getDifficultyTrustBias(1)).toBeCloseTo(0.2);
    expect(getDifficultyTrustBias(2)).toBeCloseTo(0.1);
  });

  it('高难度返回负值（抬高 adjustedScore → 普通人警觉）', () => {
    expect(getDifficultyTrustBias(4)).toBeCloseTo(-0.1);
    expect(getDifficultyTrustBias(5)).toBeCloseTo(-0.2);
  });

  it('随难度单调递减：难度越高，减去的越多，普通人越警觉', () => {
    const levels: DifficultyLevel[] = [1, 2, 3, 4, 5];
    for (let i = 1; i < levels.length; i++) {
      expect(getDifficultyTrustBias(levels[i])).toBeLessThan(getDifficultyTrustBias(levels[i - 1]));
    }
    // 明确方向断言：新手偏差 > 大师偏差，且新手为正是关键（曾写反成负）
    expect(getDifficultyTrustBias(1)).toBeGreaterThan(0);
    expect(getDifficultyTrustBias(5)).toBeLessThan(0);
  });
});
