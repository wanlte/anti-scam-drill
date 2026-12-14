// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { computeNextStage, computeStageTransition } from '../stage';
import { createDefaultEmotionVector } from '../types';
import { runTurnWithPsychology, createInitialPsychologyState } from '../engine';

// 阶段转换的"为什么"必须可解释：
// 报告页和提示条都要把变化翻译成人话，只拿到目标阶段是解释不了的。
// 这里锁住 reason 与 stage 的一致性——两者不能各说各话。

const ev = (patch: Partial<ReturnType<typeof createDefaultEmotionVector>>) => ({
  ...createDefaultEmotionVector(),
  ...patch,
});

describe('computeStageTransition 转换原因', () => {
  it('情绪阈值满足 → reason=emotion', () => {
    const r = computeStageTransition('contact', ev({ trust: 0.6, vigilance: 0.4 }), 0);
    expect(r.stage).toBe('trust');
    expect(r.reason).toBe('emotion');
  });

  it('轮次兜底触发 → reason=turn', () => {
    // 情绪完全没动（默认向量），只有停留轮数够
    const r = computeStageTransition('contact', createDefaultEmotionVector(), 2);
    expect(r.stage).toBe('trust');
    expect(r.reason).toBe('turn');
  });

  it('施压受挫回退 → reason=rollback', () => {
    const r = computeStageTransition('pressure', ev({ vigilance: 0.9, fear: 0.1 }), 0);
    expect(r.stage).toBe('trust');
    expect(r.reason).toBe('rollback');
  });

  it('最近退过一次就不再退（抑制横跳）', () => {
    // 同样的情绪条件，但刚退过 → 留在原阶段
    const r = computeStageTransition('pressure', ev({ vigilance: 0.9, fear: 0.1 }), 0, 1);
    expect(r.stage).toBe('pressure');
    expect(r.reason).toBeNull();
  });

  it('阶段不变 → reason=null', () => {
    const r = computeStageTransition('contact', createDefaultEmotionVector(), 0);
    expect(r.stage).toBe('contact');
    expect(r.reason).toBeNull();
  });

  it('reason 与 computeNextStage 的目标阶段始终一致（回退/前进/兜底全覆盖）', () => {
    const cases: Array<[Parameters<typeof computeNextStage>[0], ReturnType<typeof ev>, number]> = [
      ['contact', ev({ trust: 0.6, vigilance: 0.4 }), 0],
      ['contact', createDefaultEmotionVector(), 2],
      ['trust', ev({ vigilance: 0.9, trust: 0.1 }), 0],
      ['trust', ev({ trust: 0.7 }), 0],
      ['trust', createDefaultEmotionVector(), 2],
      ['pressure', ev({ vigilance: 0.8, fear: 0.2 }), 0],
      ['pressure', ev({ fear: 0.7, vigilance: 0.3 }), 0],
      ['pressure', createDefaultEmotionVector(), 3],
      ['request', ev({ sunk_cost: 0.6 }), 0],
      ['request', createDefaultEmotionVector(), 2],
      ['review', createDefaultEmotionVector(), 5],
    ];
    for (const [stage, vector, turns] of cases) {
      const legacy = computeNextStage(stage, vector, turns);
      const rich = computeStageTransition(stage, vector, turns);
      expect(rich.stage).toBe(legacy);
      // 换了阶段就必须给得出原因，没换就必须是 null
      if (legacy === stage) expect(rich.reason).toBeNull();
      else expect(rich.reason).not.toBeNull();
    }
  });
});

describe('引擎输出 transition', () => {
  it('发生阶段变化时返回 transition，且 turn 与当前轮数一致', async () => {
    const state = createInitialPsychologyState();
    // "好的"(+0.15) + "相信"(+0.3) → trust 0.2→0.65，越过 contact→trust 的 0.5 阈值
    const result = await runTurnWithPsychology(state, '好的，我相信你', undefined, {
      scenarioId: 'advisor-emergency',
    });
    expect(result.stageTransitioned).toBe(true);
    expect(result.transition).not.toBeNull();
    expect(result.transition!.turn).toBe(1);
    expect(result.transition!.from).toBe('contact');
    expect(result.transition!.to).toBe(result.psychologyState.currentStage);
  });

  it('阶段未变化时 transition 为 null', async () => {
    const state = createInitialPsychologyState();
    // 中性回应，不足以推动阶段
    const result = await runTurnWithPsychology(state, '嗯', undefined, {
      scenarioId: 'advisor-emergency',
    });
    expect(result.stageTransitioned).toBe(false);
    expect(result.transition).toBeNull();
  });

  it('transition 同时写进 history，报告页无需重跑引擎即可还原', async () => {
    const state = createInitialPsychologyState();
    const r1 = await runTurnWithPsychology(state, '好的，我相信你', undefined, {
      scenarioId: 'advisor-emergency',
    });
    const last = r1.psychologyState.history.at(-1)!;
    expect(last.transitionReason).toBe(r1.transition!.reason);

    // 第二轮继续，历史里应保留前一轮的原因
    const r2 = await runTurnWithPsychology(r1.psychologyState, '那我需要做什么', undefined, {
      scenarioId: 'advisor-emergency',
    });
    expect(r2.psychologyState.history[0].transitionReason).toBe(r1.transition!.reason);
  });
});
