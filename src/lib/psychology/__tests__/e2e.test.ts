import { describe, it, expect } from 'vitest';
import { createInitialPsychologyState, runTurnWithPsychology } from '../engine';
import { toLegacyTurnResult } from '../adapter';

describe('端到端：心理引擎完整流程', () => {
  it('模拟一次完整对话：从接触到收尾', async () => {
    let state = createInitialPsychologyState();
    expect(state.currentStage).toBe('contact');

    const r1 = await runTurnWithPsychology(state, '你好，你是谁');
    expect(r1.scammerReply).toBeTruthy();
    expect(r1.psychologyState.turnCount).toBe(1);
    state = r1.psychologyState;

    const r2 = await runTurnWithPsychology(state, '好的，我相信你');
    expect(r2.psychologyState.emotionVector.trust).toBeGreaterThan(state.emotionVector.trust);
    state = r2.psychologyState;

    const r3 = await runTurnWithPsychology(state, '让我想想，不太确定');
    expect(r3.psychologyState.emotionVector.hesitation).toBeGreaterThan(0);
    state = r3.psychologyState;

    const r4 = await runTurnWithPsychology(state, '真的吗？我要核实一下');
    expect(r4.psychologyState.emotionVector.vigilance).toBeGreaterThan(0.5);
    state = r4.psychologyState;

    const legacy = toLegacyTurnResult(r4, '真的吗？我要核实一下');
    expect(legacy.scammerReply).toBeTruthy();
    expect(['normal', 'defensive', 'hangup', 'help']).toContain(legacy.intent);
    expect(legacy.stage).toBeTruthy();
  });

  it('阶段可以回退：用户高度警觉时骗子被迫换招', async () => {
    let state = createInitialPsychologyState();
    state = {
      ...state,
      currentStage: 'trust',
      emotionVector: { trust: 0.5, fear: 0.2, hesitation: 0.2, vigilance: 0.3, sunk_cost: 0.0 },
    };

    const result = await runTurnWithPsychology(state, '你是骗子吧，我要核实一下，怀疑你是假的');
    expect(result.psychologyState.emotionVector.vigilance).toBeGreaterThan(0.5);
    expect(result.psychologyState.currentStage).toBeDefined();
  });
});
