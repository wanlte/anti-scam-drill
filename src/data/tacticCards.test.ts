import { describe, it, expect } from 'vitest';
import { TACTIC_CARDS } from '@/data/tacticCards';
import { SIGNALS } from '@/data/signals';

describe('话术卡数据（D7：6–8 张，骗子视角三段式）', () => {
  it('数量为 6–8 张', () => {
    expect(TACTIC_CARDS.length).toBeGreaterThanOrEqual(6);
    expect(TACTIC_CARDS.length).toBeLessThanOrEqual(8);
  });
  it('id 唯一', () => {
    expect(new Set(TACTIC_CARDS.map((c) => c.id)).size).toBe(TACTIC_CARDS.length);
  });
  it('每张卡三段齐全且非空', () => {
    for (const c of TACTIC_CARDS) {
      expect(c.hook.length).toBeGreaterThan(6);
      expect(c.why.length).toBeGreaterThan(6);
      expect(c.fix.length).toBeGreaterThan(6);
    }
  });
  it('signalId 均指向真实 SIGNALS', () => {
    const ids = new Set(SIGNALS.map((s) => s.id));
    for (const c of TACTIC_CARDS) expect(ids.has(c.signalId)).toBe(true);
  });
  it('骗子话术不重复', () => {
    expect(new Set(TACTIC_CARDS.map((c) => c.hook)).size).toBe(TACTIC_CARDS.length);
  });
});
