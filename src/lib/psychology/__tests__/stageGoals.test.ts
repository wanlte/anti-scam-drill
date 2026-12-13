import { describe, it, expect } from 'vitest';
import { STAGE_GOALS, getStageGoal } from '../stageGoals';

describe('STAGE_GOALS', () => {
  it('包含全部 5 个阶段', () => {
    const stages = Object.keys(STAGE_GOALS);
    expect(stages).toHaveLength(5);
    expect(stages).toContain('contact');
    expect(stages).toContain('trust');
    expect(stages).toContain('pressure');
    expect(stages).toContain('request');
    expect(stages).toContain('review');
  });

  it('每个阶段有 label、targetEmotion、primaryTactics、exitPoint', () => {
    for (const stage of Object.keys(STAGE_GOALS)) {
      const goal = STAGE_GOALS[stage as keyof typeof STAGE_GOALS];
      expect(goal).toHaveProperty('stage');
      expect(goal).toHaveProperty('label');
      expect(goal).toHaveProperty('targetEmotion');
      expect(goal).toHaveProperty('primaryTactics');
      expect(goal).toHaveProperty('exitPoint');
      expect(typeof goal.label).toBe('string');
      expect(typeof goal.targetEmotion).toBe('object');
      expect(Array.isArray(goal.primaryTactics)).toBe(true);
      expect(typeof goal.exitPoint).toBe('string');
    }
  });
});

describe('getStageGoal', () => {
  it("getStageGoal('contact') 返回 label='接触引流'", () => {
    const goal = getStageGoal('contact');
    expect(goal.label).toBe('接触引流');
  });

  it("getStageGoal('review') 的 targetEmotion.sunk_cost > 0.5", () => {
    const goal = getStageGoal('review');
    expect(goal.targetEmotion.sunk_cost).toBeGreaterThan(0.5);
  });
});
