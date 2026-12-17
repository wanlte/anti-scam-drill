import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  saveQuizResult,
  loadQuizResults,
  shouldPromptRetention,
} from '@/lib/quiz/storage';
import { savePracticeRecord, loadPracticeRecords } from '../storage';
import {
  recordGameResult,
  loadDifficultyHistory,
  _clearMemoryStore,
} from '@/lib/gamification/dynamicDifficulty';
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
  _clearMemoryStore();
});

afterEach(() => {
  if (originalWindow === undefined) {
    delete (globalThis as { window?: unknown }).window;
  } else {
    (globalThis as { window?: unknown }).window = originalWindow;
  }
});

const preResult: SjtResult = {
  phase: 'pre',
  score: 12,
  total: 30,
  at: 1_700_000_000_000,
  questionIds: ['sjt-1'],
};

describe('practice 桶隔离', () => {
  it('写加练不触碰 quiz 桶，不产生 QuizPhase', () => {
    saveQuizResult(preResult);
    const quizBefore = JSON.stringify(loadQuizResults());
    const retentionBefore = shouldPromptRetention();

    savePracticeRecord({
      id: 'practice-1',
      signalId: 'urgency',
      level: 3,
      score: 2,
      max: 3,
      percent: 67,
      at: 1_800_000_000_000,
    });

    expect(JSON.stringify(loadQuizResults())).toBe(quizBefore);
    expect(loadQuizResults().some(r => (r.phase as string) === 'practice')).toBe(false);
    expect(shouldPromptRetention()).toBe(retentionBefore);
    expect(loadPracticeRecords()).toHaveLength(1);
  });

  it('练习记录只写 practice 键，不写 quiz 键', () => {
    const keys: string[] = [];
    const wrapped: Storage = {
      ...makeStorage(),
      setItem: (k, v) => {
        keys.push(k);
        storage.setItem(k, v);
      },
    } as Storage;
    (globalThis as { window?: unknown }).window = { localStorage: wrapped };

    savePracticeRecord({
      id: 'practice-2',
      signalId: 'authority',
      level: 2,
      score: 3,
      max: 3,
      percent: 100,
      at: 1_800_000_000_001,
    });

    expect(keys).toEqual(['anti-scam-drill/practice']);
    expect(keys).not.toContain('anti-scam-drill/quiz');
  });

  it('难度历史带 source=practice，与演练分离', () => {
    recordGameResult(true, 3, 3, 'drill');
    recordGameResult(true, 2, 3, 'practice');
    const history = loadDifficultyHistory();
    expect(history.results.map(r => r.source)).toEqual(['drill', 'practice']);
  });
});
