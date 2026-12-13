import { describe, it, expect } from 'vitest';
import { createInitialPsychologyState, runTurnWithPsychology } from '../engine';
import type { PsychologyState } from '../types';

describe('createInitialPsychologyState', () => {
  it('返回合法初始状态：currentStage=contact, turnCount=0', () => {
    const state = createInitialPsychologyState();

    expect(state.currentStage).toBe('contact');
    expect(state.turnCount).toBe(0);
    expect(state.committedAmount).toBe(0);
    expect(state.history).toEqual([]);
    // emotionVector should be valid
    expect(state.emotionVector.trust).toBeGreaterThanOrEqual(0);
    expect(state.emotionVector.trust).toBeLessThanOrEqual(1);
    expect(state.emotionVector.fear).toBeGreaterThanOrEqual(0);
    expect(state.emotionVector.fear).toBeLessThanOrEqual(1);
    expect(state.emotionVector.hesitation).toBeGreaterThanOrEqual(0);
    expect(state.emotionVector.hesitation).toBeLessThanOrEqual(1);
    expect(state.emotionVector.vigilance).toBeGreaterThanOrEqual(0);
    expect(state.emotionVector.vigilance).toBeLessThanOrEqual(1);
    expect(state.emotionVector.sunk_cost).toBeGreaterThanOrEqual(0);
    expect(state.emotionVector.sunk_cost).toBeLessThanOrEqual(1);
  });
});

describe('runTurnWithPsychology', () => {
  it('返回完整结果（scammerReply、turnCount=1、riskLevel、susceptibility、defenseStrength、rhythm）', async () => {
    const state = createInitialPsychologyState();
    const result = await runTurnWithPsychology(state, '你好');

    expect(typeof result.scammerReply).toBe('string');
    expect(result.scammerReply.length).toBeGreaterThan(0);
    expect(result.psychologyState.turnCount).toBe(1);
    expect(['safe', 'warning', 'danger', 'critical']).toContain(result.riskLevel);
    expect(typeof result.susceptibility).toBe('number');
    expect(typeof result.defenseStrength).toBe('number');
    expect(result.rhythm).toBeDefined();
    expect(result.rhythm.parts.length).toBeGreaterThan(0);
    expect(typeof result.stageTransitioned).toBe('boolean');
    expect(typeof result.strategyId).toBe('string');
    expect(Array.isArray(result.detections)).toBe(true);
  });

  it('顺从话语增加信任', async () => {
    const state = createInitialPsychologyState();
    const initialTrust = state.emotionVector.trust;

    const result = await runTurnWithPsychology(state, '好的，我相信你，没问题');

    expect(result.psychologyState.emotionVector.trust).toBeGreaterThan(initialTrust);
  });

  it('多轮对话状态持续更新（4轮后turnCount=4）', async () => {
    let state = createInitialPsychologyState();
    const userTexts = [
      '你好',
      '好的，我相信你',
      '那我要怎么做呢',
      '已经转了5000元',
    ];

    for (const text of userTexts) {
      const result = await runTurnWithPsychology(state, text);
      state = result.psychologyState;
    }

    expect(state.turnCount).toBe(4);
    expect(state.history).toHaveLength(4);
  });
});
