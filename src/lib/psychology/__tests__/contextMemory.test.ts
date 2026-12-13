import { describe, it, expect } from 'vitest';
import { createEmptyMemory, updateContextMemory } from '../contextMemory';

describe('createEmptyMemory', () => {
  it('返回空记忆对象', () => {
    const memory = createEmptyMemory();
    expect(memory.lastUserText).toBe('');
    expect(memory.keyEntities).toEqual([]);
    expect(memory.emotionalKeywords).toEqual([]);
    expect(memory.turnCount).toBe(0);
  });
});

describe('updateContextMemory', () => {
  it('提取金额实体："我转了5000元" → keyEntities 包含 "5000元"', () => {
    const memory = createEmptyMemory();
    const updated = updateContextMemory(memory, '我转了5000元');
    expect(updated.keyEntities).toContain('5000元');
  });

  it('提取身份关键词："你是客服吗" → keyEntities 包含 "客服"', () => {
    const memory = createEmptyMemory();
    const updated = updateContextMemory(memory, '你是客服吗');
    expect(updated.keyEntities).toContain('客服');
  });

  it('提取状态关键词："我没钱，手头紧" → keyEntities 包含 "没钱" 或 "手头紧"', () => {
    const memory = createEmptyMemory();
    const updated = updateContextMemory(memory, '我没钱，手头紧');
    const hasRelevant = updated.keyEntities.includes('没钱') || updated.keyEntities.includes('手头紧');
    expect(hasRelevant).toBe(true);
  });

  it('提取情感关键词："我有点担心，很犹豫" → emotionalKeywords.length > 0', () => {
    const memory = createEmptyMemory();
    const updated = updateContextMemory(memory, '我有点担心，很犹豫');
    expect(updated.emotionalKeywords.length).toBeGreaterThan(0);
  });

  it('turnCount 递增：连续两次 updateContextMemory，turnCount 从 0 → 1 → 2', () => {
    const memory = createEmptyMemory();
    expect(memory.turnCount).toBe(0);
    const first = updateContextMemory(memory, '你好');
    expect(first.turnCount).toBe(1);
    const second = updateContextMemory(first, '再说吧');
    expect(second.turnCount).toBe(2);
  });

  it('lastUserText 更新为最新文本', () => {
    const memory = createEmptyMemory();
    const first = updateContextMemory(memory, '第一句话');
    expect(first.lastUserText).toBe('第一句话');
    const second = updateContextMemory(first, '第二句话');
    expect(second.lastUserText).toBe('第二句话');
  });

  it('不修改原对象（不可变更新）', () => {
    const memory = createEmptyMemory();
    const updated = updateContextMemory(memory, '测试文本');
    expect(memory.lastUserText).toBe('');
    expect(memory.turnCount).toBe(0);
    expect(updated.lastUserText).toBe('测试文本');
    expect(updated.turnCount).toBe(1);
  });
});
