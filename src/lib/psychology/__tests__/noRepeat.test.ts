// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { runTurnWithPsychology, createInitialPsychologyState } from '../engine';
import { createEmptyMemory, updateContextMemory } from '../contextMemory';
import { computeNextStage } from '../stage';
import { fillFirstSlotTemplate } from '../dialogue';
import { SCENARIOS } from '@/data/scenarios';

// 这一组测试守的是"得像个人在打电话"，不是"代码能跑"。
//
// 三个真实感杀手，全部来自 12 轮人工走查：
// 1. 聊到第 4 轮突然重新说"您好，这里是星辰商城售后"——开场白重播
// 2. 阶段退到 contact，于是骗子又开始自我介绍——电话不可能重播
// 3. 同一句台词隔几轮又出现一遍——判重窗口比台词池还短

type Turn = {
  turn: number;
  stage: string;
  reason?: string;
  reply: string;
};

async function runScript(scenarioId: string, lines: string[], maxTurns = 12): Promise<Turn[]> {
  let state = createInitialPsychologyState();
  let memory = createEmptyMemory();
  const out: Turn[] = [];
  for (const text of lines) {
    const r = await runTurnWithPsychology(state, text, memory, { scenarioId, maxTurns });
    out.push({
      turn: r.psychologyState.turnCount,
      stage: r.psychologyState.currentStage,
      reason: r.transition?.reason,
      reply: r.scammerReply,
    });
    state = r.psychologyState;
    memory = updateContextMemory(memory, text);
  }
  return out;
}

const SCRIPT = [
  '什么退款',
  '我没有买东西啊',
  '我要自己打官方客服核实',
  '你们工号多少',
  '我银行卡里没钱',
  '我已经按你说的转了2000',
  '还要验证码？这个不能给吧',
  '我怀疑你是骗子',
  '我要挂电话了',
  '我报警了',
  '真的假的',
  '不聊了',
];

describe('开场白只出现一次', () => {
  for (const scenario of SCENARIOS) {
    it(`${scenario.id} 的开场白在后续轮次不会再出现`, async () => {
      const turns = await runScript(scenario.id, SCRIPT);
      const opening = scenario.opening;
      const repeats = turns.filter(t => t.reply === opening);
      // 第 1 轮允许（引擎首轮可能直接复用 opening 台词），之后不允许
      const lateRepeats = repeats.filter(t => t.turn > 1);
      if (lateRepeats.length > 0) {
        console.log('开场白重播:', lateRepeats);
      }
      expect(lateRepeats).toEqual([]);
    });
  }
});

describe('阶段不会退回 contact', () => {
  it('trust 阶段警觉极高时也只留在 trust，不会重播自我介绍', () => {
    // 旧行为：trust → contact，于是 contact 节点的"您好，这里是……"被重新选中
    const ev = { trust: 0.1, fear: 0.2, hesitation: 0.3, vigilance: 0.95, sunk_cost: 0 };
    expect(computeNextStage('trust', ev)).toBe('trust');
  });

  it('走查全程没有任何一次回退落回 contact', async () => {
    const turns = await runScript('platform-refund', SCRIPT);
    // 注意区分两件事：
    // - 前几轮"留在"contact 是正常的（用户一上来就质疑，剧本不该硬推）
    // - "回退"进 contact 才是问题（等于电话重播开场白）
    const rolledBackToContact = turns.filter(t => t.reason === 'rollback' && t.stage === 'contact');
    expect(rolledBackToContact).toEqual([]);
  });
});

describe('回退抑制是窗口判定而非末尾连续', () => {
  it('中间夹一轮前进后，仍不允许再回退', async () => {
    const turns = await runScript('platform-refund', SCRIPT);
    const rollbacks = turns.filter(t => t.reason === 'rollback');
    // 12 轮里最多回退一次。旧行为会退两次以上（T8 退、T11 再退）
    expect(rollbacks.length).toBeLessThanOrEqual(1);
  });
});

describe('判重窗口够覆盖台词池', () => {
  it('12 轮里同一句台词不出现两次以上', async () => {
    for (const scenarioId of ['platform-refund', 'advisor-emergency']) {
      const turns = await runScript(scenarioId, SCRIPT);
      const counts = new Map<string, number>();
      for (const t of turns) {
        counts.set(t.reply, (counts.get(t.reply) ?? 0) + 1);
      }
      const dups = [...counts.entries()].filter(([, n]) => n > 1);
      if (dups.length > 0) console.log(`${scenarioId} 重复台词:`, dups);
      // 允许极少量重复（台词池有限时无法完全避免），但不应成为常态
      expect(dups.length).toBeLessThanOrEqual(1);
    }
  });
});

describe('槽位兜底不绕过判重', () => {
  it('唯一候选刚说过时返回 null，让调用方降级到别的层级', () => {
    const memory = {
      lastUserText: '我要报警',
      keyEntities: ['报警'],
      emotionalKeywords: [],
      turnCount: 3,
    };
    const line = fillFirstSlotTemplate(
      [{ template: '您现在{action}，通话记录反而更说不清', slots: { action: ['报警'] } }],
      memory,
      undefined,
      // 句式一样、只换了词，必须判为重复
      ['您现在挂电话，通话记录反而更说不清'],
    );
    expect(line).toBeNull();
  });

  it('有新鲜候选时优先返回新鲜的', () => {
    const memory = {
      lastUserText: '我要报警',
      keyEntities: ['报警'],
      emotionalKeywords: [],
      turnCount: 3,
    };
    const line = fillFirstSlotTemplate(
      [
        { template: '您现在{action}，通话记录反而更说不清', slots: { action: ['报警'] } },
        { template: '您要{action}也行，那我这边先把单子关掉', slots: { action: ['报警'] } },
      ],
      memory,
      undefined,
      ['您现在挂电话，通话记录反而更说不清'],
    );
    expect(line).toBe('您要报警也行，那我这边先把单子关掉');
  });
});

describe('质疑判定不依赖情绪词', () => {
  // 实测踩过的坑：用户连续说"我要自己打官方客服核实""你怎么知道我的卡号"
  // "我要报警了"——最明确的质疑，但一句情绪词都没有（没说"我怀疑"），
  // 于是被判为"没在质疑"，继续用 fallbackVariants 的自我介绍，
  // 第 4 轮还在说"您好，这里是星辰商城售后"。
  const DOUBTING_UTTERANCES = [
    '我要自己打官方客服核实一下',
    '你怎么知道我的卡号',
    '我要报警了',
    '这个验证码不能给',
    '我打电话问一下我室友',
  ];

  for (const text of DOUBTING_UTTERANCES) {
    it(`「${text}」会被识别为质疑，不用自我介绍回应`, async () => {
      const turns = await runScript('platform-refund', [text, text, text]);
      // 用户一开始就在防守，骗子不该自顾自地念开场自我介绍
      const opening = '您好，这里是星辰商城售后客服，请问您是星河用户吗？有一笔退款需要您配合一下。';
      expect(turns[0].reply).not.toBe(opening);
    });
  }
});
