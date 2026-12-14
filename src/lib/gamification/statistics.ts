// 统计系统：胜率、平均轮次、信号检测率

const STATISTICS_KEY = 'anti-scam-drill/reverse-statistics';

export interface ReverseStatistics {
  totalGames: number;
  wins: number;
  losses: number;
  totalTurns: number;
  signalDetectionCount: number;
  recentGames: Array<{
    won: boolean;
    turns: number;
    signals: number;
    timestamp: number;
  }>;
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

export function loadStatistics(): ReverseStatistics {
  return read<ReverseStatistics>(STATISTICS_KEY, {
    totalGames: 0,
    wins: 0,
    losses: 0,
    totalTurns: 0,
    signalDetectionCount: 0,
    recentGames: [],
  });
}

export function saveStatistics(stats: ReverseStatistics): void {
  write(STATISTICS_KEY, stats);
}

export function updateStatistics(
  current: ReverseStatistics,
  won: boolean,
  turns: number,
  signals: number,
): ReverseStatistics {
  const updated: ReverseStatistics = {
    ...current,
    totalGames: current.totalGames + 1,
    wins: current.wins + (won ? 1 : 0),
    losses: current.losses + (won ? 0 : 1),
    totalTurns: current.totalTurns + turns,
    signalDetectionCount: current.signalDetectionCount + signals,
    recentGames: [
      { won, turns, signals, timestamp: Date.now() },
      ...current.recentGames,
    ].slice(0, 100), // 只保留最近 100 场
  };

  saveStatistics(updated);
  return updated;
}

export function getWinRate(stats: ReverseStatistics): number {
  if (stats.totalGames === 0) return 0;
  return stats.wins / stats.totalGames;
}

export function getAverageTurns(stats: ReverseStatistics): number {
  if (stats.totalGames === 0) return 0;
  return stats.totalTurns / stats.totalGames;
}

export function getSignalDetectionRate(stats: ReverseStatistics): number {
  if (stats.totalTurns === 0) return 0;
  return stats.signalDetectionCount / stats.totalTurns;
}

// 测试辅助：清除内存存储
export function _clearMemoryStore(): void {
  memoryStore.clear();
}
