// 加练桶（practice）——独立于测试卷测验（quiz）的存储。
// 隔离守卫：本文件不 import @/lib/quiz/storage，也不使用 QuizPhase；
// 写加练永远不会触碰 anti-scam-drill/quiz 键。

import type { SignalId } from '@/lib/types';

const KEY = 'anti-scam-drill/practice';
const MAX_RECORDS = 20;

export interface PracticeRecord {
  id: string;
  signalId: SignalId;
  /** 3 = easy / 2 = medium / 1 = hard */
  level: 1 | 2 | 3;
  score: number;
  max: number;
  percent: number;
  at: number;
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadPracticeRecords(): PracticeRecord[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as PracticeRecord[]) : [];
  } catch {
    return [];
  }
}

export function savePracticeRecord(record: PracticeRecord): PracticeRecord[] {
  if (!isBrowser()) return [record];
  try {
    const list = loadPracticeRecords();
    list.unshift(record);
    const trimmed = list.slice(0, MAX_RECORDS);
    window.localStorage.setItem(KEY, JSON.stringify(trimmed));
    return trimmed;
  } catch {
    return loadPracticeRecords();
  }
}

export function getLatestPractice(signalId?: SignalId): PracticeRecord | null {
  const list = loadPracticeRecords();
  if (!signalId) return list[0] ?? null;
  return list.find(r => r.signalId === signalId) ?? null;
}

export function clearPracticeRecords(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
