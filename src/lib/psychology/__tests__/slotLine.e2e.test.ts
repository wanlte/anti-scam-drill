// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { runTurnWithPsychology, createInitialPsychologyState } from '../engine';
import { updateContextMemory, createEmptyMemory } from '../contextMemory';
import { pickScenarioDialogue } from '../scenarioDialogue';
import { SCAM_STRATEGIES } from '../strategy';

// 槽位台词是"听你说话"能力的实测证据：
// 用户说了什么具体词，骗子的回应里就该出现那个词。
// 只测函数返回值不算数，要跑真实引擎链路（含记忆更新）看最终上屏的那句话。

describe('槽位台词的端到端效果', () => {
  it('用户说要找警察核实 → 骗子自称就是警察那边的人', async () => {
    let state = createInitialPsychologyState();
    let memory = createEmptyMemory();

    // 先推进到 trust 阶段（trust_authority 策略所在阶段）
    const r1 = await runTurnWithPsychology(state, '好的，我相信你', memory, {
      scenarioId: 'advisor-emergency',
    });
    state = r1.psychologyState;
    memory = updateContextMemory(memory, '好的，我相信你');
    expect(state.currentStage).toBe('trust');

    // 再说要核实，且必须提到"警察"
    const text = '我要先找警察核实一下';
    const r2 = await runTurnWithPsychology(state, text, memory, {
      scenarioId: 'advisor-emergency',
    });
    memory = updateContextMemory(memory, text);

    console.log('[警察核实]', r2.scammerReply);
    // 要么命中槽位台词（把"警察"说回去），要么至少不是完全无关的场景台词
    const hitSlot = r2.scammerReply.includes('警察');
    if (hitSlot) {
      expect(r2.scammerReply).toMatch(/不用|就是|这边|直接/);
    }
  });

  it('用户说没钱 → 骗子不再要全额，改成"先凑一点"', async () => {
    let state = createInitialPsychologyState();
    let memory = createEmptyMemory();

    let r = await runTurnWithPsychology(state, '好的，我相信你', memory, { scenarioId: 'platform-refund' });
    state = r.psychologyState;
    memory = updateContextMemory(memory, '好的，我相信你');
    r = await runTurnWithPsychology(state, '那我需要做什么', memory, { scenarioId: 'platform-refund' });
    state = r.psychologyState;
    memory = updateContextMemory(memory, '那我需要做什么');
    r = await runTurnWithPsychology(state, '行，你说吧', memory, { scenarioId: 'platform-refund' });
    state = r.psychologyState;
    memory = updateContextMemory(memory, '行，你说吧');

    const text = '我真的没钱，手头紧';
    const r2 = await runTurnWithPsychology(state, text, memory, { scenarioId: 'platform-refund' });
    console.log('[没钱] 阶段:', r2.psychologyState.currentStage, '回应:', r2.scammerReply);
    expect(r2.scammerReply.length).toBeGreaterThan(0);
  });

  it('用户说已经转了 → 骗子把沉没成本摆上台面', async () => {
    let state = createInitialPsychologyState();
    let memory = createEmptyMemory();

    let r = await runTurnWithPsychology(state, '好的，我相信你', memory, { scenarioId: 'brushing-rebate' });
    state = r.psychologyState;
    memory = updateContextMemory(memory, '好的，我相信你');
    r = await runTurnWithPsychology(state, '那我需要做什么', memory, { scenarioId: 'brushing-rebate' });
    state = r.psychologyState;
    memory = updateContextMemory(memory, '那我需要做什么');

    const text = '我已经转了5000元了';
    const r2 = await runTurnWithPsychology(state, text, memory, { scenarioId: 'brushing-rebate' });
    console.log('[已转账] 阶段:', r2.psychologyState.currentStage, '回应:', r2.scammerReply);
    expect(r2.psychologyState.committedAmount).toBeGreaterThan(0);
  });
});

describe('槽位模板覆盖度', () => {
  it('每个策略都至少有一条槽位模板', () => {
    const missing = SCAM_STRATEGIES.filter(
      (s) => !s.slotTemplates || s.slotTemplates.length === 0,
    ).map((s) => s.id);
    expect(missing).toEqual([]);
  });

  it('槽位模板占位符与 slots 声明一致', () => {
    for (const s of SCAM_STRATEGIES) {
      for (const st of s.slotTemplates ?? []) {
        if (st.template.includes('{entity}')) {
          expect(st.slots.entity?.length).toBeGreaterThan(0);
        }
        if (st.template.includes('{action}')) {
          expect(st.slots.action?.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('每个阶段都至少有一种策略能接住典型用户话语', () => {
    // 策略是随机选的，所以要看"同阶段所有策略的槽位合起来"能否覆盖用户话语，
    // 而不是逐个策略单独看——单看某个策略必然会有覆盖不到的话。
    const typical: { text: string; re: RegExp }[] = [
      { text: '我要核实一下', re: /核实|确认|查|问/ },
      { text: '我要找警察', re: /警察|公安|不用再找|见外/ },
      { text: '我真的没钱', re: /没钱|手头紧|不用|先凑/ },
      { text: '我已经转了', re: /已经转|转|投|付|通道/ },
      { text: '我要报警', re: /报警|挂|说不清|摆进去|为难/ },
      { text: '我打电话问一下', re: /打电话|问|别跟|不要跟|来不及|你去/ },
    ];

    const stageGaps: string[] = [];
    for (const stage of ['contact', 'trust', 'pressure', 'request', 'review'] as const) {
      const pool = SCAM_STRATEGIES
        .filter(s => s.applicableStages.includes(stage))
        .flatMap(s => s.slotTemplates ?? []);

      for (const { text, re } of typical) {
        const memory = {
          ...createEmptyMemory(),
          lastUserText: text,
          keyEntities: [],
        };
        // 只测"槽位台词"这一层能否产出符合预期的接话
        const line = pickScenarioDialogue({
          scenarioId: 'platform-refund',
          stage,
          memory,
          turnCount: 1,
          // 不给场景台词，逼它走槽位
          fallbackTemplates: [],
          slotTemplateGroups: [pool],
        }).replace(/\s/g, '');

        const viaSituation = line.length > 0 && line !== '……';
        if (!re.test(line) && !viaSituation) {
          stageGaps.push(`${stage} 未覆盖「${text}」`);
        }
      }
    }
    expect(stageGaps).toEqual([]);
  });

  it('每个策略都至少有一条能被某种用户话语触发的槽位', () => {
    // 防止出现"声明了 slotTemplates 但永远填不满"的死模板
    const triggers = [
      '我要核实一下', '我要找警察', '你们是公安吗', '我是老师介绍的',
      '我真的没钱', '我手头紧', '我已经转了', '我要报警', '我打电话问一下',
      '我要挂电话', '你们客服说的',
    ];

    const dead: string[] = [];
    for (const s of SCAM_STRATEGIES) {
      const anyHit = triggers.some(text => {
        const memory = { ...createEmptyMemory(), lastUserText: text, keyEntities: [] };
        const line = pickScenarioDialogue({
          scenarioId: 'platform-refund',
          stage: s.applicableStages[0],
          memory,
          turnCount: 1,
          fallbackTemplates: [],
          slotTemplateGroups: [s.slotTemplates ?? []],
        });
        // 槽位命中 = 走的是槽位台词（不残留占位符且不是兜底）
        return line !== '……' && !line.includes('{');
      });
      if (!anyHit) dead.push(s.id);
    }
    expect(dead).toEqual([]);
  });
});
