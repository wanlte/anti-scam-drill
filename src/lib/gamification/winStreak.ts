// 连胜状态持久化

const STORAGE_KEY = 'anti-scam-drill/win-streak';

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

export function loadWinStreak(): number {
  return read<number>(STORAGE_KEY, 0);
}

export function saveWinStreak(streak: number): void {
  write(STORAGE_KEY, streak);
}

// 测试辅助：清除内存存储
export function _clearMemoryStore(): void {
  memoryStore.clear();
}
