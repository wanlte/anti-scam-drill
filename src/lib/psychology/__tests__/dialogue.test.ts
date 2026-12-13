import { describe, it, expect } from 'vitest';
import { fillSlots, pickDialogue } from '../dialogue';
import type { DialogueStrategy } from '../dialogue';
import type { ContextMemory } from '../types';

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
  it('填充 entity 和 action 槽位，结果不包含 "{entity}" 或 "{action}"', () => {
    const template = '就是因为{entity}才要{action}啊';
    const slots = { entity: ['客服'], action: ['转账'] };
    const memory = makeMemory();
    const result = fillSlots(template, slots, memory);
    expect(result).not.toBeNull();
    expect(result).not.toContain('{entity}');
    expect(result).not.toContain('{action}');
    expect(result).toContain('客服');
    expect(result).toContain('转账');
  });

  it('无法填充时返回 null', () => {
    const template = '就是因为{entity}才要{action}啊';
    const slots = { entity: [], action: [] };
    const memory = makeMemory();
    const result = fillSlots(template, slots, memory);
    expect(result).toBeNull();
  });

  it('只填充部分槽位时返回 null（需要全部填充）', () => {
    const template = '就是因为{entity}才要{action}啊';
    const slots = { entity: ['客服'], action: [] };
    const memory = makeMemory();
    const result = fillSlots(template, slots, memory);
    expect(result).toBeNull();
  });

  it('无槽位的模板直接返回原文', () => {
    const template = '你好啊';
    const slots = {};
    const memory = makeMemory();
    const result = fillSlots(template, slots, memory);
    expect(result).toBe('你好啊');
  });
});

describe('pickDialogue', () => {
  it('优先使用匹配的槽位模板（condition 满足时）', () => {
    const strategy: DialogueStrategy = {
      id: 'urgency',
      label: '施压策略',
      applicableStages: ['stage1' as any],
      condition: (memory: ContextMemory) => memory.keyEntities.length > 0,
      templates: ['常规台词A', '常规台词B'],
      signals: [],
      slotTemplates: [
        {
          template: '就是因为{entity}才要{action}啊',
          slots: { entity: ['客服'], action: ['转账'] },
        },
      ],
    };
    const memory = makeMemory({ keyEntities: ['客服'] });
    const result = pickDialogue(strategy, memory);
    expect(result).toContain('客服');
    expect(result).toContain('转账');
  });

  it('无匹配模板时降级到常规池', () => {
    const strategy: DialogueStrategy = {
      id: 'urgency',
      label: '施压策略',
      applicableStages: ['stage1' as any],
      condition: (_memory: ContextMemory) => false,
      templates: ['常规台词A', '常规台词B'],
      signals: [],
      slotTemplates: [
        {
          template: '就是因为{entity}才要{action}啊',
          slots: { entity: ['客服'], action: ['转账'] },
        },
      ],
    };
    const memory = makeMemory({ keyEntities: [] });
    const result = pickDialogue(strategy, memory);
    expect(['常规台词A', '常规台词B']).toContain(result);
  });

  it('槽位无法填充时降级到常规池', () => {
    const strategy: DialogueStrategy = {
      id: 'urgency',
      label: '施压策略',
      applicableStages: ['stage1' as any],
      condition: (_memory: ContextMemory) => true,
      templates: ['常规台词A', '常规台词B'],
      signals: [],
      slotTemplates: [
        {
          template: '就是因为{entity}才要{action}啊',
          slots: { entity: [], action: [] },
        },
      ],
    };
    const memory = makeMemory();
    const result = pickDialogue(strategy, memory);
    expect(['常规台词A', '常规台词B']).toContain(result);
  });
});
