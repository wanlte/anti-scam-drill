import { describe, it, expect, beforeEach } from 'vitest';
import {
  ACHIEVEMENTS,
  loadAchievements,
  saveAchievement,
  hasAchievement,
  _clearMemoryStore,
} from '../achievement';
import type { AchievementId } from '../achievement';

describe('ACHIEVEMENTS', () => {
  it('包含 6-8 个核心成就', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(6);
    expect(ACHIEVEMENTS.length).toBeLessThanOrEqual(8);
  });

  it('每个成就都有完整的定义', () => {
    for (const achievement of ACHIEVEMENTS) {
      expect(achievement.id).toBeTruthy();
      expect(achievement.name).toBeTruthy();
      expect(achievement.description).toBeTruthy();
      expect(achievement.icon).toBeTruthy();
      expect(achievement.condition).toBeDefined();
    }
  });

  it('成就 ID 唯一', () => {
    const ids = ACHIEVEMENTS.map(a => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('loadAchievements', () => {
  beforeEach(() => {
    _clearMemoryStore();
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('初始状态返回空数组', () => {
    const achievements = loadAchievements();
    expect(Array.isArray(achievements)).toBe(true);
    expect(achievements.length).toBe(0);
  });
});

describe('saveAchievement', () => {
  beforeEach(() => {
    _clearMemoryStore();
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('保存成就后能加载', () => {
    const id: AchievementId = 'first_win';
    saveAchievement(id);
    const achievements = loadAchievements();
    expect(achievements).toContain(id);
  });

  it('重复保存不会重复', () => {
    const id: AchievementId = 'first_win';
    saveAchievement(id);
    saveAchievement(id);
    const achievements = loadAchievements();
    expect(achievements.filter(a => a === id)).toHaveLength(1);
  });
});

describe('hasAchievement', () => {
  beforeEach(() => {
    _clearMemoryStore();
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('未获得的成就返回 false', () => {
    expect(hasAchievement('first_win')).toBe(false);
  });

  it('已获得的成就返回 true', () => {
    saveAchievement('first_win');
    expect(hasAchievement('first_win')).toBe(true);
  });
});
