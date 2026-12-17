import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  loadSelfTest,
  saveSelfTest,
  loadChecklist,
  toggleChecklistStep,
  clearSafecallState,
} from '../storage';
import { saveQuizResult } from '@/lib/quiz/storage';
import type { SjtResult } from '@/lib/types';

function makeStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    removeItem: (k: string) => void map.delete(k),
    setItem: (k: string, v: string) => void map.set(k, v),
  };
}

const originalWindow = (globalThis as { window?: unknown }).window;
let storage: Storage;

beforeEach(() => {
  storage = makeStorage();
  (globalThis as { window?: unknown }).window = { localStorage: storage };
});

afterEach(() => {
  if (originalWindow === undefined) {
    delete (globalThis as { window?: unknown }).window;
  } else {
    (globalThis as { window?: unknown }).window = originalWindow;
  }
});

describe('safecall 本地状态', () => {
  it('三选自查落盘并在刷新后读回', () => {
    expect(loadSelfTest()).toBeNull();
    saveSelfTest('unsure', 1_800_000_000_000);
    expect(loadSelfTest()).toEqual({ answer: 'unsure', at: 1_800_000_000_000 });
  });

  it('清单勾选与时间戳，取消勾选同步移除时间戳', () => {
    const first = toggleChecklistStep('stop', 1_800_000_000_000);
    expect(first.checked).toEqual(['stop']);
    expect(first.stamps.stop).toBe(1_800_000_000_000);

    const second = toggleChecklistStep('call', 1_800_000_000_500);
    expect(second.checked).toEqual(['stop', 'call']);

    const third = toggleChecklistStep('stop', 1_800_000_001_000);
    expect(third.checked).toEqual(['call']);
    expect(third.stamps).toEqual({ call: 1_800_000_000_500 });
  });

  it('绝不写 quiz 桶', () => {
    const result: SjtResult = {
      phase: 'pre',
      score: 10,
      total: 30,
      at: 1_700_000_000_000,
      questionIds: [],
    };
    saveQuizResult(result);
    const quizBefore = storage.getItem('anti-scam-drill/quiz');

    saveSelfTest('yes', 1_800_000_000_000);
    toggleChecklistStep('stop', 1_800_000_000_100);
    clearSafecallState();

    expect(storage.getItem('anti-scam-drill/quiz')).toBe(quizBefore);
    expect(storage.getItem('safecall.selfTest')).toBeNull();
    expect(storage.getItem('safecall.checklist')).toBeNull();
  });
});
