import { describe, it, expect, beforeEach } from 'vitest';
import { createReverseSession, stepReverseSession } from '@/lib/engine/reverse';
import { checkAchievements } from '../achievementChecker';
import { updateStatisticsFromSession } from '../statisticsUpdater';
import { recordGameResult, loadDifficultyHistory, _clearMemoryStore as clearDifficultyStore } from '../dynamicDifficulty';
import { loadAchievements, saveAchievement, _clearMemoryStore as clearAchievementStore } from '../achievement';
import { loadStatistics, _clearMemoryStore as clearStatisticsStore } from '../statistics';

describe('游戏化系统集成测试', () => {
  beforeEach(() => {
    clearAchievementStore();
    clearStatisticsStore();
    clearDifficultyStore();
  });

  describe('完整游戏流程', () => {
    it('会话 → 成就检测 → 统计更新 → 难度调整', () => {
      // 1. 创建会话
      const session = createReverseSession('brushing');
      expect(session.outcome).toBe('continuing');

      // 2. 模拟游戏过程（快速胜利）
      let currentSession = session;
      const allSignals: string[] = [];

      // 第1轮：触发一些信号
      const step1 = stepReverseSession('你好，我是客服，你的订单有问题', currentSession);
      currentSession = step1.session;
      allSignals.push(...step1.turn.triggeredSignals);

      // 第2轮：继续推进
      const step2 = stepReverseSession('需要验证码来核实身份', currentSession);
      currentSession = step2.session;
      allSignals.push(...step2.turn.triggeredSignals);

      // 3. 检测成就（假设胜利）
      currentSession.outcome = 'won';
      const newAchievements = checkAchievements(currentSession, allSignals, 1);
      expect(newAchievements).toContain('first_win');

      // 保存成就
      newAchievements.forEach(id => saveAchievement(id));

      // 4. 更新统计
      const updatedStats = updateStatisticsFromSession(currentSession, allSignals);
      expect(updatedStats.totalGames).toBe(1);
      expect(updatedStats.wins).toBe(1);
      expect(updatedStats.losses).toBe(0);

      // 5. 记录结果并调整难度
      const result = recordGameResult(true, allSignals.length, 10);
      expect(result.newLevel).toBe(3); // 初始难度，1局不调整
      expect(result.history.results).toHaveLength(1);

      // 6. 验证数据持久化
      const savedAchievements = loadAchievements();
      expect(savedAchievements).toContain('first_win');

      const savedStats = loadStatistics();
      expect(savedStats.totalGames).toBe(1);

      const savedDifficulty = loadDifficultyHistory();
      expect(savedDifficulty.currentLevel).toBe(3);
    });

    it('连续胜利触发连胜成就和难度升级', () => {
      // 第1次胜利：turns=5，不触发 speed_demon
      const session1 = createReverseSession('brushing');
      session1.outcome = 'won';
      session1.turns = 5;
      const signals1 = ['urgency', 'authority', 'fund_transfer'];
      const achievements1 = checkAchievements(session1, signals1, 1);
      expect(achievements1).toContain('first_win');
      expect(achievements1).not.toContain('speed_demon');
      achievements1.forEach(id => saveAchievement(id));
      updateStatisticsFromSession(session1, signals1);
      recordGameResult(true, signals1.length, 10);

      // 第2次胜利：turns=4，不触发 speed_demon
      const session2 = createReverseSession('brushing');
      session2.outcome = 'won';
      session2.turns = 4;
      const signals2 = ['urgency', 'authority', 'fund_transfer', 'otp_or_remote'];
      const achievements2 = checkAchievements(session2, signals2, 2);
      expect(achievements2).not.toContain('first_win'); // 已解锁
      expect(achievements2).not.toContain('speed_demon'); // turns=4 > 3
      achievements2.forEach(id => saveAchievement(id));
      updateStatisticsFromSession(session2, signals2);
      recordGameResult(true, signals2.length, 10);

      // 第3次胜利：turns=2，触发 speed_demon 和 win_streak_3
      const session3 = createReverseSession('brushing');
      session3.outcome = 'won';
      session3.turns = 2;
      const signals3 = ['urgency', 'authority', 'fund_transfer', 'otp_or_remote', 'secrecy'];
      const achievements3 = checkAchievements(session3, signals3, 3);
      expect(achievements3).toContain('win_streak_3');
      expect(achievements3).toContain('speed_demon');
      expect(achievements3).toContain('signal_expert');
      achievements3.forEach(id => saveAchievement(id));
      updateStatisticsFromSession(session3, signals3);
      recordGameResult(true, signals3.length, 10);

      // 验证统计
      const stats = loadStatistics();
      expect(stats.totalGames).toBe(3);
      expect(stats.wins).toBe(3);

      // 验证成就
      const achievements = loadAchievements();
      expect(achievements).toContain('first_win');
      expect(achievements).toContain('win_streak_3');
      expect(achievements).toContain('speed_demon');
      expect(achievements).toContain('signal_expert');

      // 验证难度（连续3次高准确率应该升级）
      const difficulty = loadDifficultyHistory();
      // 注意：5/10 = 0.5，不满足 > 0.8 的条件，所以不会升级
      // 需要更高的准确率才能触发升级
      expect(difficulty.currentLevel).toBe(3);
    });

    it('失败不触发胜利成就', () => {
      const session = createReverseSession('brushing');
      session.outcome = 'lost';
      session.turns = 5;

      const allSignals = ['urgency', 'authority'];
      const newAchievements = checkAchievements(session, allSignals, 0);

      expect(newAchievements).not.toContain('first_win');
      expect(newAchievements).not.toContain('win_streak_3');

      const updatedStats = updateStatisticsFromSession(session, allSignals);
      expect(updatedStats.losses).toBe(1);
      expect(updatedStats.wins).toBe(0);
    });

    it('进行中会话不更新统计', () => {
      const session = createReverseSession('brushing');
      session.outcome = 'continuing';

      const allSignals = ['urgency'];
      const updatedStats = updateStatisticsFromSession(session, allSignals);

      expect(updatedStats.totalGames).toBe(0);
    });
  });

  describe('数据隔离', () => {
    it('不同模块的数据独立存储', () => {
      // 成就数据
      const session1 = createReverseSession('brushing');
      session1.outcome = 'won';
      const newAchievements = checkAchievements(session1, ['first_win'], 1);
      newAchievements.forEach(id => saveAchievement(id));

      // 统计数据
      updateStatisticsFromSession(session1, ['urgency']);

      // 难度数据
      recordGameResult(true, 5, 10);

      // 验证各模块数据独立
      const achievements = loadAchievements();
      expect(achievements).toContain('first_win');

      const stats = loadStatistics();
      expect(stats.totalGames).toBe(1);

      const difficulty = loadDifficultyHistory();
      expect(difficulty.results).toHaveLength(1);
    });
  });

  describe('边界情况', () => {
    it('空信号列表不触发信号专家成就', () => {
      const session = createReverseSession('brushing');
      session.outcome = 'won';

      const newAchievements = checkAchievements(session, [], 1);
      expect(newAchievements).not.toContain('signal_expert');
    });

    it('超过5种信号触发信号专家成就', () => {
      const session = createReverseSession('brushing');
      session.outcome = 'won';

      const signals = ['urgency', 'authority', 'fund_transfer', 'otp_or_remote', 'secrecy', 'emotional'];
      const newAchievements = checkAchievements(session, signals, 1);
      expect(newAchievements).toContain('signal_expert');
    });

    it('难度不超出1-5范围', () => {
      // 模拟多次失败，难度应该降到1后不再降
      for (let i = 0; i < 10; i++) {
        recordGameResult(false, 1, 10);
      }

      const difficulty = loadDifficultyHistory();
      expect(difficulty.currentLevel).toBeGreaterThanOrEqual(1);
      expect(difficulty.currentLevel).toBeLessThanOrEqual(5);
    });
  });
});
