import { describe, it, expect } from 'vitest';
import { fillSlots, fillFirstSlotTemplate, pickDialogue } from '../dialogue';
import type { DialogueStrategy } from '../dialogue';
import type { ContextMemory } from '../types';

// 槽位台词的核心约束：只填用户真的说过的词。
// 硬填一个用户没提过的词，会产生"答非所问"的台词，比不说更假。

function makeMemory(overrides?: Partial<ContextMemory>): ContextMemory {
  return {
    lastUserText: '',
    keyEntities: [],
    emotionalKeywords: [],
    turnCount: 0,
    ...overrides,
  };
}

describe('fillSlots', () => {
  it('用户说过槽位词时填充，结果不残留占位符', () => {
    const template = '就是因为{entity}才要{action}啊';
    const slots = { entity: ['客服'], action: ['转账'] };
    const memory = makeMemory({ lastUserText: '你们客服让我转账，是真的吗' });
    const result = fillSlots(template, slots, memory);
    expect(result).not.toBeNull();
    expect(result).not.toContain('{entity}');
    expect(result).not.toContain('{action}');
    expect(result).toContain('客服');
    expect(result).toContain('转账');
  });

  it('用户没提过槽位词时返回 null（不硬填）', () => {
    const template = '就是因为{entity}才要{action}啊';
    const slots = { entity: ['客服'], action: ['转账'] };
    const memory = makeMemory({ lastUserText: '我不太明白你什么意思' });
    expect(fillSlots(template, slots, memory)).toBeNull();
  });

  it('槽位候选为空时返回 null', () => {
    const template = '就是因为{entity}才要{action}啊';
    const memory = makeMemory({ lastUserText: '客服让我转账' });
    expect(fillSlots(template, { entity: [], action: [] }, memory)).toBeNull();
  });

  it('只填充部分槽位时返回 null（需要全部填充）', () => {
    const template = '就是因为{entity}才要{action}啊';
    const slots = { entity: ['客服'], action: ['转账'] };
    // 只提了身份，没提动作
    const memory = makeMemory({ lastUserText: '客服刚给我打电话' });
    expect(fillSlots(template, slots, memory)).toBeNull();
  });

  it('无槽位的模板直接返回原文', () => {
    const memory = makeMemory();
    expect(fillSlots('你好啊', {}, memory)).toBe('你好啊');
  });

  it('同一槽位出现多次时全部替换', () => {
    const memory = makeMemory({ lastUserText: '警察说要保密' });
    const result = fillSlots('{entity}说的，{entity}让我别告诉别人', { entity: ['警察'] }, memory);
    expect(result).toBe('警察说的，警察让我别告诉别人');
  });

  it('keyEntities 里提取到的词也算"说过"', () => {
    const memory = makeMemory({ lastUserText: '', keyEntities: ['已经转了'] });
    const result = fillSlots('您{action}，那更得赶紧', { action: ['已经转了', '已经付了'] }, memory);
    expect(result).toBe('您已经转了，那更得赶紧');
  });
});

describe('fillFirstSlotTemplate', () => {
  const memory = makeMemory({ lastUserText: '我想找警察核实一下' });

  it('返回第一个能填满的模板', () => {
    const filled = fillFirstSlotTemplate(
      [
        { template: '您不用找{entity}了', slots: { entity: ['银行'] } },
        { template: '您不用找{entity}了，我就是', slots: { entity: ['警察', '公安'] } },
      ],
      memory,
    );
    expect(filled).toBe('您不用找警察了，我就是');
  });

  it('全部填不满时返回 null', () => {
    expect(
      fillFirstSlotTemplate([{ template: '{entity}在此', slots: { entity: ['老师'] } }], memory),
    ).toBeNull();
  });

  it('空数组或 undefined 返回 null', () => {
    expect(fillFirstSlotTemplate([], memory)).toBeNull();
    expect(fillFirstSlotTemplate(undefined, memory)).toBeNull();
  });
});

describe('pickDialogue', () => {
  function makeStrategy(overrides?: Partial<DialogueStrategy>): DialogueStrategy {
    return {
      id: 'urgency',
      label: '施压策略',
      applicableStages: ['pressure'],
      condition: (m: ContextMemory) => m.keyEntities.length > 0,
      templates: ['常规台词A', '常规台词B'],
      signals: [],
      slotTemplates: [
        {
          template: '就是因为{entity}才要{action}啊',
          slots: { entity: ['客服'], action: ['转账'] },
        },
      ],
      ...overrides,
    };
  }

  it('condition 满足且槽位可填时优先用槽位台词', () => {
    const memory = makeMemory({ keyEntities: ['客服'], lastUserText: '客服让我转账' });
    const result = pickDialogue(makeStrategy(), memory);
    expect(result).toContain('客服');
    expect(result).toContain('转账');
  });

  it('condition 不满足时降级到常规池', () => {
    const memory = makeMemory({ keyEntities: [], lastUserText: '客服让我转账' });
    const result = pickDialogue(makeStrategy({ condition: () => false }), memory);
    expect(['常规台词A', '常规台词B']).toContain(result);
  });

  it('槽位无法填充时降级到常规池', () => {
    const memory = makeMemory({ keyEntities: ['客服'], lastUserText: '我不明白' });
    const result = pickDialogue(makeStrategy(), memory);
    expect(['常规台词A', '常规台词B']).toContain(result);
  });

  it('确定性选择：同一 turnCount 总取同一句', () => {
    const strategy = makeStrategy({ slotTemplates: [] });
    const memory = makeMemory({ turnCount: 1 });
    expect(pickDialogue(strategy, memory)).toBe(pickDialogue(strategy, memory));
  });

  it('templates 为空时返回空串而不是崩溃', () => {
    expect(pickDialogue(makeStrategy({ templates: [], slotTemplates: [] }), makeMemory())).toBe('');
  });
});
