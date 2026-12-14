import { describe, it, expect, beforeEach } from 'vitest';
import { checkAchievements } from '../achievementChecker';
import { saveAchievement, loadAchievements, hasAchievement, _clearMemoryStore } from '../achievement';
import type { ReverseSession } from '@/lib/engine/reverse';

describe('checkAchievements', () => {
  beforeEach(() => {
    _clearMemoryStore();
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('首次胜利解锁首杀成就', () => {
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 5,
      outcome: 'won',
    };
    
    const newAchievements = checkAchievements(session, []);
    expect(newAchievements).toContain('first_win');
  });

  it('连续 3 次胜利解锁三连胜', () => {
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 5,
      outcome: 'won',
    };
    
    // 模拟连续 3 次胜利
    const winStreak = 3;
    const newAchievements = checkAchievements(session, [], winStreak);
    expect(newAchievements).toContain('win_streak_3');
  });

  it('3 轮内完成解锁速度恶魔', () => {
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 3,
      outcome: 'won',
    };
    
    const newAchievements = checkAchievements(session, []);
    expect(newAchievements).toContain('speed_demon');
  });

  it('已获得的成就不重复解锁', () => {
    saveAchievement('first_win');
    
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 5,
      outcome: 'won',
    };
    
    const newAchievements = checkAchievements(session, []);
    expect(newAchievements).not.toContain('first_win');
  });

  it('失败不解锁胜利成就', () => {
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 5,
      outcome: 'lost',
    };
    
    const newAchievements = checkAchievements(session, []);
    expect(newAchievements).not.toContain('first_win');
  });
});
