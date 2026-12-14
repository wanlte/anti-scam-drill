import { describe, it, expect, beforeEach } from 'vitest';
import { updateStatisticsFromSession } from '../statisticsUpdater';
import { loadStatistics, _clearMemoryStore } from '../statistics';
import type { ReverseSession } from '@/lib/engine/reverse';

describe('updateStatisticsFromSession', () => {
  beforeEach(() => {
    _clearMemoryStore();
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('胜利会话更新胜场', () => {
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 5,
      outcome: 'won',
    };
    
    const signals = ['urgency', 'authority', 'fund_transfer'];
    const updated = updateStatisticsFromSession(session, signals);
    
    expect(updated.totalGames).toBe(1);
    expect(updated.wins).toBe(1);
    expect(updated.losses).toBe(0);
    expect(updated.totalTurns).toBe(5);
    expect(updated.signalDetectionCount).toBe(3);
  });

  it('失败会话更新败场', () => {
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 8,
      outcome: 'lost',
    };
    
    const signals = ['urgency', 'authority'];
    const updated = updateStatisticsFromSession(session, signals);
    
    expect(updated.totalGames).toBe(1);
    expect(updated.wins).toBe(0);
    expect(updated.losses).toBe(1);
    expect(updated.totalTurns).toBe(8);
    expect(updated.signalDetectionCount).toBe(2);
  });

  it('进行中的会话不更新', () => {
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 3,
      outcome: 'continuing',
    };
    
    const signals = ['urgency'];
    const updated = updateStatisticsFromSession(session, signals);
    
    expect(updated.totalGames).toBe(0);
  });

  it('最近游戏记录保留最多 100 条', () => {
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 5,
      outcome: 'won',
    };
    
    // 连续更新 105 次
    for (let i = 0; i < 105; i++) {
      updateStatisticsFromSession(session, ['urgency']);
    }
    
    const stats = loadStatistics();
    expect(stats.recentGames.length).toBe(100);
  });
});
