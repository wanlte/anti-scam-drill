import { describe, it, expect } from 'vitest';
import {
  getScenarioBaseLines,
  classifyUserSituation,
  pickScenarioDialogue,
} from '../scenarioDialogue';
import { createEmptyMemory } from '../contextMemory';
import type { ContextMemory } from '../types';
import { getScenario } from '@/data/scenarios';

function makeMemory(overrides: Partial<ContextMemory> = {}): ContextMemory {
  return {
    ...createEmptyMemory(),
    ...overrides,
  };
}

const FORBIDDEN = ['客服', '公安', '洗钱', '安全账户'];

describe('getScenarioBaseLines', () => {
  it('advisor-emergency 的 contact 台词来自该场景节点，且不含跨角色词', () => {
    const scenario = getScenario('advisor-emergency')!;
    const lines = getScenarioBaseLines('advisor-emergency', 'contact', makeMemory());

    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(scenario.nodes[0].fallbackVariants).toContain(line);
      for (const word of FORBIDDEN) {
        expect(line).not.toContain(word);
      }
    }
  });

  it('用户质疑且节点有 rejectionVariants 时用 rejectionVariants', () => {
    const scenario = getScenario('advisor-emergency')!;
    const node = scenario.nodes[1];
    expect(node.rejectionVariants?.length).toBeGreaterThan(0);

    const lines = getScenarioBaseLines(
      'advisor-emergency',
      'trust',
      makeMemory({ emotionalKeywords: ['怀疑'] }),
    );

    expect(lines).toEqual(node.rejectionVariants);
  });

  it('scenarioId 为空 / 未知 → 返回空数组', () => {
    expect(getScenarioBaseLines(undefined, 'contact', makeMemory())).toEqual([]);
    expect(getScenarioBaseLines('no-such-scenario', 'contact', makeMemory())).toEqual([]);
  });
});

describe('classifyUserSituation', () => {
  it('识别没钱类实体', () => {
    expect(classifyUserSituation(makeMemory({ keyEntities: ['没钱'] }))).toBe('no_money');
    expect(classifyUserSituation(makeMemory({ keyEntities: ['手头紧'] }))).toBe('no_money');
  });

  it('识别已付款类实体', () => {
    expect(classifyUserSituation(makeMemory({ keyEntities: ['已经转了'] }))).toBe('paid');
  });

  it('无关实体 → other', () => {
    expect(classifyUserSituation(makeMemory({ keyEntities: ['客服'] }))).toBe('other');
  });
});

describe('pickScenarioDialogue', () => {
  it('用户说"我没钱" + pressure + turnCount=1 → 台词呼应手头紧', () => {
    const reply = pickScenarioDialogue({
      scenarioId: 'advisor-emergency',
      stage: 'pressure',
      memory: makeMemory({ keyEntities: ['没钱'] }),
      turnCount: 1,
      fallbackTemplates: ['我是公安局的'],
    });

    expect(reply.includes('手头紧') || reply.includes('紧')).toBe(true);
    expect(reply).not.toContain('公安');
  });

  it('用户说"我已经转了5000元" + review + turnCount=1 → 台词提到之前的投入', () => {
    const reply = pickScenarioDialogue({
      scenarioId: 'advisor-emergency',
      stage: 'review',
      memory: makeMemory({ keyEntities: ['已经转了', '5000元'] }),
      turnCount: 1,
      fallbackTemplates: ['我是公安局的'],
    });

    expect(reply).toContain('投');
  });

  it('偶数轮用基础台词，不重复呼应句', () => {
    const scenario = getScenario('advisor-emergency')!;
    const reply = pickScenarioDialogue({
      scenarioId: 'advisor-emergency',
      stage: 'pressure',
      memory: makeMemory({ keyEntities: ['没钱'] }),
      turnCount: 2,
      fallbackTemplates: ['我是公安局的'],
    });

    expect(scenario.nodes[2].fallbackVariants).toContain(reply);
  });

  it('未知 scenarioId → 降级到 fallbackTemplates', () => {
    const reply = pickScenarioDialogue({
      scenarioId: 'no-such-scenario',
      stage: 'contact',
      memory: makeMemory(),
      turnCount: 3,
      fallbackTemplates: ['降级台词A', '降级台词B'],
    });

    expect(reply).toBe('降级台词B');
  });

  it('空场景 + 空 fallback → 返回省略号且不抛错', () => {
    expect(() =>
      pickScenarioDialogue({
        scenarioId: undefined,
        stage: 'contact',
        memory: makeMemory(),
        turnCount: 0,
        fallbackTemplates: [],
      }),
    ).not.toThrow();

    expect(
      pickScenarioDialogue({
        scenarioId: undefined,
        stage: 'contact',
        memory: makeMemory(),
        turnCount: 0,
        fallbackTemplates: [],
      }),
    ).toBe('……');
  });
});
