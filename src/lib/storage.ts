import type { DrillSnapshot } from '@/lib/types';

// localStorage 存最近 3 次演练快照。
// 同构：浏览器才会真正读写，Node 环境静默 no-op。

const KEY = 'anti-scam-drill/history';
const MAX = 3;

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function saveHistory(snapshot: DrillSnapshot): void {
  if (!isBrowser()) return;
  try {
    const raw = window.localStorage.getItem(KEY);
    const list: DrillSnapshot[] = raw ? JSON.parse(raw) : [];
    list.unshift(snapshot);
    const deduped = list.slice(0, MAX);
    window.localStorage.setItem(KEY, JSON.stringify(deduped));
  } catch {
    // quota exceeded 或隐私模式：静默忽略
  }
}

export function loadHistory(): DrillSnapshot[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function clearHistory(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
