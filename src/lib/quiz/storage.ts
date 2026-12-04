import type { QuizPhase, SjtResult } from '@/lib/types';

// SJT 测验结果存储（WP12）——零后端，仅 localStorage。
// 同构：浏览器才真正读写，Node 环境静默 no-op。

const KEY = 'anti-scam-drill/quiz';
const MAX_RESULTS = 10;
const RETENTION_GAP_MS = 7 * 24 * 60 * 60 * 1000; // 7 天

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function saveQuizResult(result: SjtResult): SjtResult[] {
  if (!isBrowser()) return [result];
  try {
    const list = loadQuizResults();
    list.unshift(result);
    const trimmed = list.slice(0, MAX_RESULTS);
    window.localStorage.setItem(KEY, JSON.stringify(trimmed));
    return trimmed;
  } catch {
    return loadQuizResults();
  }
}

export function loadQuizResults(): SjtResult[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) as SjtResult[] : [];
  } catch {
    return [];
  }
}

export function getLatestResult(phase: QuizPhase): SjtResult | null {
  return loadQuizResults().find(r => r.phase === phase) ?? null;
}

/**
 * 是否提示做 7 天留存测验：
 * 做过至少一次测验，且最近一次测验距今满 7 天。
 */
export function shouldPromptRetention(now: number = Date.now()): boolean {
  const list = loadQuizResults();
  if (list.length === 0) return false;
  const latest = list[0]; // saveQuizResult 始终 unshift
  return now - latest.at >= RETENTION_GAP_MS;
}

export function clearQuizResults(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
