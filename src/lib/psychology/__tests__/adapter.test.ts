// 适配器测试：PsychologyTurnResult → TurnResult（旧格式）

import { describe, expect, it } from 'vitest';
import { toLegacyTurnResult } from '../adapter';
import type { PsychologyTurnResult } from '../types';
import type { TurnResult } from '@/lib/types';

function makePsychResult(overrides: Partial<PsychologyTurnResult> = {}): PsychologyTurnResult {
  return {
    scammerReply: '你好，我是客服',
    detections: [],
    psychologyState: {
      emotionVector: {
        trust: 0.3,
        fear: 0.2,
        hesitation: 0.4,
        vigilance: 0.5,
        sunk_cost: 0.1,
      },
      currentStage: 'trust',
      turnCount: 2,
      committedAmount: 0,
      history: [],
    },
    strategyId: 'trust_building',
    stageTransitioned: false,
    riskLevel: 'warning',
    susceptibility: 0.5,
    defenseStrength: 0.5,
    rhythm: {
      splitIntoMultiple: false,
      parts: ['你好，我是客服'],
      delays: [0],
      simulateRetract: false,
    },
    ...overrides,
  };
}

describe('toLegacyTurnResult', () => {
  it('返回兼容旧 TurnResult 的结构', () => {
    const psychResult = makePsychResult({
      scammerReply: '测试回复',
      detections: [
        { signal: 'urgency', source: 'rule', evidence: '紧急', turnIndex: 0, confidence: 0.8 },
      ],
    });

    const legacy: TurnResult = toLegacyTurnResult(psychResult, '好的');

    // 必填字段都存在
    expect(legacy.scammerReply).toBe('测试回复');
    expect(legacy.detections).toHaveLength(1);
    expect(legacy.detections[0].signal).toBe('urgency');
    expect(typeof legacy.nextNodeIndex).toBe('number');
    expect(typeof legacy.isTerminal).toBe('boolean');
    expect(['normal', 'defensive', 'hangup', 'help']).toContain(legacy.intent);
  });

  it('stage 字段来自心理状态的 currentStage', () => {
    const psychResult = makePsychResult({
      psychologyState: {
        emotionVector: {
          trust: 0.3,
          fear: 0.2,
          hesitation: 0.4,
          vigilance: 0.5,
          sunk_cost: 0.1,
        },
        currentStage: 'pressure',
        turnCount: 3,
        committedAmount: 0,
        history: [],
      },
    });

    const legacy = toLegacyTurnResult(psychResult, '好的');

    expect(legacy.stage).toBe('pressure');
  });

  it('isTerminal 在 review + 高沉没成本时为 true', () => {
    const psychResult = makePsychResult({
      psychologyState: {
        emotionVector: {
          trust: 0.1,
          fear: 0.3,
          hesitation: 0.2,
          vigilance: 0.2,
          sunk_cost: 0.9, // 高沉没成本
        },
        currentStage: 'review', // review 阶段
        turnCount: 5,
        committedAmount: 5000,
        history: [],
      },
    });

    const legacy = toLegacyTurnResult(psychResult, '好的');

    expect(legacy.isTerminal).toBe(true);
  });

  it('isTerminal 在非 review 阶段时为 false', () => {
    const psychResult = makePsychResult({
      psychologyState: {
        emotionVector: {
          trust: 0.1,
          fear: 0.3,
          hesitation: 0.2,
          vigilance: 0.2,
          sunk_cost: 0.9,
        },
        currentStage: 'pressure', // 非 review
        turnCount: 3,
        committedAmount: 5000,
        history: [],
      },
    });

    const legacy = toLegacyTurnResult(psychResult, '好的');

    expect(legacy.isTerminal).toBe(false);
  });

  it('intent 通过 mapEmotionToIntent 转换', () => {
    // 高警觉 + 低信任 → hangup
    const psychResult = makePsychResult({
      psychologyState: {
        emotionVector: {
          trust: 0.1,
          fear: 0.2,
          hesitation: 0.2,
          vigilance: 0.9,
          sunk_cost: 0.1,
        },
        currentStage: 'contact',
        turnCount: 1,
        committedAmount: 0,
        history: [],
      },
    });

    const legacy = toLegacyTurnResult(psychResult, '我要报警');

    expect(legacy.intent).toBe('hangup');
  });

  it('nextNodeIndex 使用 turnCount 近似', () => {
    const psychResult = makePsychResult({
      psychologyState: {
        emotionVector: {
          trust: 0.3,
          fear: 0.2,
          hesitation: 0.4,
          vigilance: 0.5,
          sunk_cost: 0.1,
        },
        currentStage: 'trust',
        turnCount: 3,
        committedAmount: 0,
        history: [],
      },
    });

    const legacy = toLegacyTurnResult(psychResult, '好的');

    expect(legacy.nextNodeIndex).toBe(3);
  });

  it('defense 字段调用 assessDefense 评估', () => {
    const psychResult = makePsychResult();

    const legacy = toLegacyTurnResult(psychResult, '我要报警');

    expect(legacy.defense).toBeDefined();
    expect(legacy.defense?.kind).toBe('terminate');
  });
});
