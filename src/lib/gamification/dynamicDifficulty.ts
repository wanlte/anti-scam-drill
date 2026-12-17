// 动态难度调整：根据最近表现自动升降级

import type { DifficultyLevel } from './difficulty';

const DYNAMIC_DIFFICULTY_KEY = 'anti-scam-drill/dynamic-difficulty';

export interface DifficultyHistory {
  results: Array<{ won: boolean; accuracy: number; source?: 'practice' | 'drill' }>;
  currentLevel: DifficultyLevel;
}

// 内存回退（测试环境 / SSR）
const memoryStore = new Map<string, unknown>();

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function read<T>(key: string, fallback: T): T {
  if (isBrowser()) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }
  return (memoryStore.get(key) as T) ?? fallback;
}

function write(key: string, value: unknown): void {
  if (isBrowser()) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // 隐私模式 / quota 超限：静默忽略
    }
  } else {
    memoryStore.set(key, value);
  }
}

export function loadDifficultyHistory(): DifficultyHistory {
  return read<DifficultyHistory>(DYNAMIC_DIFFICULTY_KEY, { results: [], currentLevel: 3 });
}

export function saveDifficultyHistory(history: DifficultyHistory): void {
  write(DYNAMIC_DIFFICULTY_KEY, history);
}

/**
 * 根据最近 N 局表现调整难度。
 * 连续3次准确率>80% → 升级
 * 连续3次准确率<50% → 降级
 */
export function adjustDifficulty(
  history: DifficultyHistory,
  lastNGames: number = 5,
): DifficultyLevel {
  const recent = history.results.slice(-lastNGames);
  if (recent.length < 3) return history.currentLevel;

  const last3 = recent.slice(-3);
  const allAbove80 = last3.every(r => r.accuracy > 0.8);
  const allBelow50 = last3.every(r => r.accuracy < 0.5);

  if (allAbove80 && history.currentLevel < 5) {
    return (history.currentLevel + 1) as DifficultyLevel;
  }
  if (allBelow50 && history.currentLevel > 1) {
    return (history.currentLevel - 1) as DifficultyLevel;
  }
  return history.currentLevel;
}

/** 记录一局结果并返回新难度 */
export function recordGameResult(
  won: boolean,
  signalsDetected: number,
  totalSignals: number,
  source: 'practice' | 'drill' = 'drill',
): { newLevel: DifficultyLevel; history: DifficultyHistory } {
  const history = loadDifficultyHistory();
  const accuracy = totalSignals > 0 ? signalsDetected / totalSignals : 0;
  history.results.push({ won, accuracy, source });
  // 只保留最近 20 局
  if (history.results.length > 20) {
    history.results = history.results.slice(-20);
  }
  const newLevel = adjustDifficulty(history);
  history.currentLevel = newLevel;
  saveDifficultyHistory(history);
  return { newLevel, history };
}

// 测试辅助：清除内存存储
export function _clearMemoryStore(): void {
  memoryStore.clear();
}
