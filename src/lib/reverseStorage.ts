import type { ReverseSession } from '@/lib/engine/reverse';

// 反转挑战历史记录的 localStorage 持久化。
// 类似 drill history，但专门存反转会话（session + 完整 turn 记录）。

export interface ReverseHistoryRecord {
  id: string;
  scenarioId?: string;
  session: ReverseSession;
  turns: { userText: string; aiResponse: string; tier: string; score: number; signals: string[] }[];
  settledAt: number;
}

const KEY = 'anti-scam-drill/reverse-history';
const MAX_RECORDS = 10; // 只保留最近 10 条

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadReverseHistory(): ReverseHistoryRecord[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as ReverseHistoryRecord[];
  } catch { /* ignore */ }
  return [];
}

export function saveReverseHistory(record: ReverseHistoryRecord): void {
  if (!isBrowser()) return;
  try {
    const existing = loadReverseHistory();
    const next = [record, ...existing].slice(0, MAX_RECORDS);
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch { /* quota / privacy mode */ }
}

export function clearReverseHistory(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(KEY);
}
