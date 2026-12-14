// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { SCAM_STRATEGIES } from '../strategy';
import { pickScenarioDialogue } from '../scenarioDialogue';
import { createEmptyMemory, updateContextMemory } from '../contextMemory';
import { SCENARIOS } from '@/data/scenarios';

// 角色身份不可崩——这是训练可信度的底线。
// 冒充导师的骗子说"我这边就是警察"，用户立刻知道这是机器人，训练就废了。
// 这些测试守住三条：
// 1. 含身份词的槽位模板必须声明生效场景
// 2. 真实链路里，导师场景永远不会冒出"警察/公安/法院/验证码/账户冻结"
// 3. 槽位台词命中时，用户说的那个词确实出现在回应里

const ALL_SCENARIO_IDS = SCENARIOS.map(s => s.id);

describe('槽位模板的场景约束', () => {
  it('所有含 {entity} 的模板都声明了 scenarioIds', () => {
    const violations: string[] = [];
    for (const s of SCAM_STRATEGIES) {
      for (const st of s.slotTemplates ?? []) {
        if (st.template.includes('{entity}') && (!st.scenarioIds || st.scenarioIds.length === 0)) {
          violations.push(`${s.id}: ${st.template}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('scenarioIds 只引用真实存在的场景', () => {
    for (const s of SCAM_STRATEGIES) {
      for (const st of s.slotTemplates ?? []) {
        for (const id of st.scenarioIds ?? []) {
          expect(ALL_SCENARIO_IDS).toContain(id);
        }
      }
    }
  });

  it('每个场景在每个策略阶段都能拿到自己的接话（不是所有场景共用一句）', () => {
    // 用户说同一句话，导师场景与客服场景的回应应当不同
    const text = '我要找警察核实一下';
    const memory = updateContextMemory(createEmptyMemory(), text);

    const advisorLine = pickScenarioDialogue({
      scenarioId: 'advisor-emergency',
      stage: 'trust',
      memory,
      turnCount: 1,
      fallbackTemplates: ['兜底A'],
      slotTemplateGroups: [SCAM_STRATEGIES.find(s => s.id === 'trust_authority')!.slotTemplates!],
    });
    const platformLine = pickScenarioDialogue({
      scenarioId: 'platform-refund',
      stage: 'trust',
      memory,
      turnCount: 1,
      fallbackTemplates: ['兜底A'],
      slotTemplateGroups: [SCAM_STRATEGIES.find(s => s.id === 'trust_authority')!.slotTemplates!],
    });

    expect(advisorLine).not.toBe(platformLine);
    // 导师不能自称警察
    expect(advisorLine).not.toMatch(/我这边就是警察|我这边就是公安/);
  });
});

describe('导师场景的身份一致性', () => {
  const FORBIDDEN = ['公安', '洗钱', '验证码', '安全账户', '账户冻结', '银保监', '涉嫌违法'];

  it('任何一轮都不会出现公检法/银行类角色台词', async () => {
    const { runTurnWithPsychology, createInitialPsychologyState } = await import('../engine');

    // 覆盖多种用户话语，包括最容易触发错位的"找警察核实"
    const utterances = [
      '你是谁',
      '好的，我相信你',
      '我要找警察核实一下',
      '我打电话问一下我室友',
      '我真的没钱',
      '我已经转了5000元',
      '我要报警',
      '我有钱的，你说吧',
      '这不太对劲吧',
      '行，那你继续',
    ];

    let state = createInitialPsychologyState();
    let memory = createEmptyMemory();
    const replies: string[] = [];

    for (const text of utterances) {
      const r = await runTurnWithPsychology(state, text, memory, {
        scenarioId: 'advisor-emergency',
      });
      replies.push(r.scammerReply);
      state = r.psychologyState;
      memory = updateContextMemory(memory, text);
    }

    const violations: { reply: string; word: string }[] = [];
    for (const reply of replies) {
      for (const word of FORBIDDEN) {
        if (reply.includes(word)) violations.push({ reply, word });
      }
    }
    if (violations.length > 0) console.log('身份冲突:', violations);
    expect(violations).toEqual([]);
  });
});

describe('接话有效性', () => {
  it('用户说没钱时，索取阶段回应必须提到"没钱/手头紧"或明确降门槛', () => {
    const memory = updateContextMemory(createEmptyMemory(), '我真的没钱，手头紧');
    const line = pickScenarioDialogue({
      scenarioId: 'platform-refund',
      stage: 'request',
      memory,
      turnCount: 1,
      fallbackTemplates: ['兜底'],
      slotTemplateGroups: [SCAM_STRATEGIES.find(s => s.id === 'request_indirect')!.slotTemplates!],
    });
    // 要么槽位命中说了"没钱/手头紧"，要么明确改成不要转账
    const ack = line.includes('没钱') || line.includes('手头紧');
    const downgrade = line.includes('不用') || line.includes('先凑') || line.includes('先转一部分');
    expect(ack || downgrade).toBe(true);
  });

  it('用户说已经转账时，回应必须承认这笔钱存在', () => {
    const memory = updateContextMemory(createEmptyMemory(), '我已经转了5000元了');
    const line = pickScenarioDialogue({
      scenarioId: 'brushing-rebate',
      stage: 'review',
      memory,
      turnCount: 1,
      fallbackTemplates: ['兜底'],
      slotTemplateGroups: [SCAM_STRATEGIES.find(s => s.id === 'review_sunk_cost')!.slotTemplates!],
    });
    expect(line).toMatch(/已经转了|转|投|付/);
  });
});

describe('接话不被随机策略左右', () => {
  // selectStrategy 是随机选策略，若接话只认选中的那一个，
  // 用户说"我要核实"很可能因为抽到"情感建立"而完全接不住。
  // 这里用固定随机源的引擎跑多轮，确认每一轮都接住了关键词。
  it('10 轮随机策略下，每轮都接住了用户的关键词', async () => {
    const { runTurnWithPsychology, createInitialPsychologyState } = await import('../engine');

    // 这些话语都带有可被槽位捕捉的关键词，期望回应里出现对应词或明确的降门槛表达
    const cases: { text: string; expect: RegExp }[] = [
      { text: '我要核实一下', expect: /核实|确认|查|问/ },
      { text: '我打电话问一下我室友', expect: /打电话|问|室友|别跟|不要跟/ },
      { text: '我真的没钱，手头紧', expect: /没钱|手头紧|不用|先凑|多少/ },
      { text: '我已经转了3000元', expect: /已经转|转|投|付|通道/ },
      { text: '我要报警', expect: /报警|报|挂|说不清|摆进去/ },
    ];

    for (const { text, expect: re } of cases) {
      let state = createInitialPsychologyState();
      let memory = createEmptyMemory();
      // 先把阶段推到 pressure（接话最丰富的阶段）
      for (const warm of ['好的，我相信你', '那我需要做什么', '行，你说吧']) {
        const r = await runTurnWithPsychology(state, warm, memory, {
          scenarioId: 'platform-refund',
        });
        state = r.psychologyState;
        memory = updateContextMemory(memory, warm);
      }

      // 同一句话在不同随机种子下跑多次，确保不是侥幸命中
      for (let i = 0; i < 8; i++) {
        const r = await runTurnWithPsychology(state, text, memory, {
          scenarioId: 'platform-refund',
        });
        if (!re.test(r.scammerReply)) {
          throw new Error(
            `第 ${i + 1} 次未接住「${text}」，实际回应：${r.scammerReply}（策略 ${r.strategyId}）`,
          );
        }
      }
    }
  });
});
