import { describe, it, expect, beforeEach } from 'vitest';
import {
  adjustDifficulty,
  recordGameResult,
  loadDifficultyHistory,
  saveDifficultyHistory,
  _clearMemoryStore,
  type DifficultyHistory,
} from '../dynamicDifficulty';

describe('动态难度调整', () => {
  beforeEach(() => {
    _clearMemoryStore();
  });

  describe('adjustDifficulty', () => {
    it('初始难度为 3', () => {
      const history: DifficultyHistory = { results: [], currentLevel: 3 };
      expect(adjustDifficulty(history)).toBe(3);
    });

    it('不足 3 局不调整', () => {
      const history: DifficultyHistory = {
        results: [
          { won: true, accuracy: 0.9 },
          { won: true, accuracy: 0.85 },
        ],
        currentLevel: 3,
      };
      expect(adjustDifficulty(history)).toBe(3);
    });

    it('连续 3 次准确率 > 80% 升级到 4', () => {
      const history: DifficultyHistory = {
        results: [
          { won: true, accuracy: 0.85 },
          { won: true, accuracy: 0.9 },
          { won: true, accuracy: 0.88 },
        ],
        currentLevel: 3,
      };
      expect(adjustDifficulty(history)).toBe(4);
    });

    it('连续 3 次准确率 < 50% 降级到 2', () => {
      const history: DifficultyHistory = {
        results: [
          { won: false, accuracy: 0.3 },
          { won: false, accuracy: 0.4 },
          { won: false, accuracy: 0.35 },
        ],
        currentLevel: 3,
      };
      expect(adjustDifficulty(history)).toBe(2);
    });

    it('不超出 1-5 范围（最高 5）', () => {
      const history: DifficultyHistory = {
        results: [
          { won: true, accuracy: 0.9 },
          { won: true, accuracy: 0.85 },
          { won: true, accuracy: 0.88 },
        ],
        currentLevel: 5,
      };
      expect(adjustDifficulty(history)).toBe(5);
    });

    it('不超出 1-5 范围（最低 1）', () => {
      const history: DifficultyHistory = {
        results: [
          { won: false, accuracy: 0.3 },
          { won: false, accuracy: 0.4 },
          { won: false, accuracy: 0.35 },
        ],
        currentLevel: 1,
      };
      expect(adjustDifficulty(history)).toBe(1);
    });

    it('混合表现不调整', () => {
      const history: DifficultyHistory = {
        results: [
          { won: true, accuracy: 0.9 },
          { won: false, accuracy: 0.4 },
          { won: true, accuracy: 0.85 },
        ],
        currentLevel: 3,
      };
      expect(adjustDifficulty(history)).toBe(3);
    });

    it('只看最近 5 局', () => {
      const history: DifficultyHistory = {
        results: [
          { won: false, accuracy: 0.3 },
          { won: false, accuracy: 0.4 },
          { won: false, accuracy: 0.35 },
          { won: true, accuracy: 0.9 },
          { won: true, accuracy: 0.85 },
          { won: true, accuracy: 0.88 },
        ],
        currentLevel: 3,
      };
      // 最近 5 局是 [0.4, 0.35, 0.9, 0.85, 0.88]，最后 3 局都 > 80%
      expect(adjustDifficulty(history, 5)).toBe(4);
    });
  });

  describe('recordGameResult', () => {
    it('记录结果并返回新难度', () => {
      const result = recordGameResult(true, 8, 10);
      expect(result.newLevel).toBe(3); // 初始 3，1 局不调整
      expect(result.history.results).toHaveLength(1);
      expect(result.history.results[0].accuracy).toBe(0.8);
    });

    it('连续 3 次高准确率自动升级', () => {
      recordGameResult(true, 9, 10);
      recordGameResult(true, 9, 10);
      const result = recordGameResult(true, 9, 10);
      expect(result.newLevel).toBe(4);
    });

    it('只保留最近 20 局', () => {
      for (let i = 0; i < 25; i++) {
        recordGameResult(true, 8, 10);
      }
      const history = loadDifficultyHistory();
      expect(history.results).toHaveLength(20);
    });

    it('totalSignals 为 0 时准确率为 0', () => {
      const result = recordGameResult(false, 0, 0);
      expect(result.history.results[0].accuracy).toBe(0);
    });
  });

  describe('持久化', () => {
    it('保存后可加载', () => {
      const history: DifficultyHistory = {
        results: [{ won: true, accuracy: 0.9 }],
        currentLevel: 4,
      };
      saveDifficultyHistory(history);
      const loaded = loadDifficultyHistory();
      expect(loaded.currentLevel).toBe(4);
      expect(loaded.results).toHaveLength(1);
    });
  });
});
