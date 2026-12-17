import { describe, it, expect } from 'vitest';
import { summarizeLatestReverse } from '@/lib/reverse/summarizeLatest';
import { loadReverseHistory, type ReverseHistoryRecord } from '@/lib/reverseStorage';

function rec(patch: Partial<ReverseHistoryRecord> = {}): ReverseHistoryRecord {
  return {
    id: `r${Math.random()}`,
    settledAt: 1700000000000,
    turns: [{ userText: '', aiResponse: '', tier: 'normal', score: 1, signals: ['urgency', 'authority'] }],
    session: {
      dangerScore: 1, normalStreak: 3, hangupCount: 0, verifyCount: 0,
      turns: 5, outcome: 'won', outcomeReason: '话术链已推进到资产层。',
    },
    ...patch,
  };
}

describe('summarizeLatestReverse（D3/D11：最近一局 + 空态，不造假）', () => {
  it('无记录 → 空态', () => {
    const s = summarizeLatestReverse([]);
    expect(s.outcome).toBe('empty');
    expect(s.turns).toBe(0);
    expect(s.settledAt).toBeNull();
  });
  it('continuing 记录视为空态', () => {
    const r = rec();
    r.session.outcome = 'continuing';
    expect(summarizeLatestReverse([r]).outcome).toBe('empty');
  });
  it('won → 结论来自 outcomeReason，统计命中信号数', () => {
    const s = summarizeLatestReverse([rec()]);
    expect(s.outcome).toBe('won');
    expect(s.detail).toBe('话术链已推进到资产层。');
    expect(s.turns).toBe(5);
    expect(s.signals).toBe(2);
  });
  it('lost → 结论不写「诱导完成」', () => {
    const r = rec();
    r.session.outcome = 'lost';
    const s = summarizeLatestReverse([r]);
    expect(s.outcome).toBe('lost');
    expect(s.headline).not.toContain('诱导完成');
  });
  it('累计总局数与胜率来自全部已结算记录', () => {
    const r1 = rec(), r2 = rec();
    r2.session.outcome = 'lost';
    const s = summarizeLatestReverse([r1, r2]);
    expect(s.totalGames).toBe(2);
    expect(s.winRate).toBe(50);
  });
  it('localStorage 读失败 → loadReverseHistory 返回空数组（不崩）', () => {
    const g = globalThis as Record<string, unknown>;
    const prev = g.window;
    g.window = { localStorage: { getItem: () => { throw new Error('denied'); } } };
    try {
      expect(loadReverseHistory()).toEqual([]);
      expect(summarizeLatestReverse(loadReverseHistory()).outcome).toBe('empty');
    } finally {
      g.window = prev;
    }
  });
});
