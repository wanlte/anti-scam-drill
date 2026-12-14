import { describe, it, expect, beforeEach } from 'vitest';
import {
  loadStatistics,
  saveStatistics,
  updateStatistics,
  getWinRate,
  getAverageTurns,
  _clearMemoryStore,
} from '../statistics';
import type { ReverseStatistics } from '../statistics';

describe('loadStatistics', () => {
  beforeEach(() => {
    _clearMemoryStore();
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('初始状态返回默认统计', () => {
    const stats = loadStatistics();
    expect(stats.totalGames).toBe(0);
    expect(stats.wins).toBe(0);
    expect(stats.losses).toBe(0);
    expect(stats.totalTurns).toBe(0);
    expect(stats.signalDetectionCount).toBe(0);
  });
});

describe('saveStatistics', () => {
  beforeEach(() => {
    _clearMemoryStore();
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('保存后能加载', () => {
    const stats: ReverseStatistics = {
      totalGames: 10,
      wins: 6,
      losses: 4,
      totalTurns: 50,
      signalDetectionCount: 25,
      recentGames: [],
    };

    saveStatistics(stats);
    const loaded = loadStatistics();
    expect(loaded.totalGames).toBe(10);
    expect(loaded.wins).toBe(6);
  });
});

describe('updateStatistics', () => {
  beforeEach(() => {
    _clearMemoryStore();
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('胜利时更新胜场和总场次', () => {
    const initial = loadStatistics();
    const updated = updateStatistics(initial, true, 5, 3);

    expect(updated.totalGames).toBe(1);
    expect(updated.wins).toBe(1);
    expect(updated.losses).toBe(0);
    expect(updated.totalTurns).toBe(5);
    expect(updated.signalDetectionCount).toBe(3);
  });

  it('失败时更新败场和总场次', () => {
    const initial = loadStatistics();
    const updated = updateStatistics(initial, false, 8, 2);

    expect(updated.totalGames).toBe(1);
    expect(updated.wins).toBe(0);
    expect(updated.losses).toBe(1);
    expect(updated.totalTurns).toBe(8);
    expect(updated.signalDetectionCount).toBe(2);
  });
});

describe('getWinRate', () => {
  it('无游戏时返回 0', () => {
    const stats: ReverseStatistics = {
      totalGames: 0,
      wins: 0,
      losses: 0,
      totalTurns: 0,
      signalDetectionCount: 0,
      recentGames: [],
    };
    expect(getWinRate(stats)).toBe(0);
  });

  it('计算胜率', () => {
    const stats: ReverseStatistics = {
      totalGames: 10,
      wins: 6,
      losses: 4,
      totalTurns: 50,
      signalDetectionCount: 25,
      recentGames: [],
    };
    expect(getWinRate(stats)).toBe(0.6);
  });
});

describe('getAverageTurns', () => {
  it('无游戏时返回 0', () => {
    const stats: ReverseStatistics = {
      totalGames: 0,
      wins: 0,
      losses: 0,
      totalTurns: 0,
      signalDetectionCount: 0,
      recentGames: [],
    };
    expect(getAverageTurns(stats)).toBe(0);
  });

  it('计算平均轮次', () => {
    const stats: ReverseStatistics = {
      totalGames: 5,
      wins: 3,
      losses: 2,
      totalTurns: 25,
      signalDetectionCount: 15,
      recentGames: [],
    };
    expect(getAverageTurns(stats)).toBe(5);
  });
});
