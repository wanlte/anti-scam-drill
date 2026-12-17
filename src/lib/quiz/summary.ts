// 测试卷测验的轻量读侧辅助：逐信号得分、最钝信号、三时点读数。
// 纯函数，不读写存储。

import type { BuiltQuiz, QuizGrade } from '@/lib/quiz/engine';
import type { QuizPhase, SjtResult, SignalId } from '@/lib/types';

export interface SignalScore {
  gained: number;
  max: number;
}

export function scoreBySignal(
  quiz: BuiltQuiz,
  grade: QuizGrade,
): Partial<Record<SignalId, SignalScore>> {
  const out: Partial<Record<SignalId, SignalScore>> = {};
  for (const detail of grade.details) {
    const q = quiz.questions.find(item => item.id === detail.questionId);
    if (!q) continue;
    const bucket = (out[q.signalId] ??= { gained: 0, max: 0 });
    bucket.gained += detail.gained;
    bucket.max += detail.maxScore;
  }
  return out;
}

/** 最钝信号：得分率最低的信号；无数据返回 null */
export function weakestSignal(
  result: SjtResult | null,
): { signalId: SignalId; gained: number; max: number; rate: number } | null {
  const scores = result?.signalScores;
  if (!scores) return null;
  let worst: { signalId: SignalId; gained: number; max: number; rate: number } | null = null;
  for (const [signalId, s] of Object.entries(scores) as Array<[SignalId, SignalScore]>) {
    if (s.max <= 0) continue;
    const rate = s.gained / s.max;
    if (!worst || rate < worst.rate) {
      worst = { signalId, gained: s.gained, max: s.max, rate };
    }
  }
  return worst;
}

export function percentOf(result: SjtResult | null): number | null {
  if (!result || result.total <= 0) return null;
  return Math.round((result.score / result.total) * 100);
}

export function latestByPhase(results: SjtResult[]): Record<QuizPhase, SjtResult | null> {
  // results 由 saveQuizResult unshift，越靠前越新
  return {
    pre: results.find(r => r.phase === 'pre') ?? null,
    post: results.find(r => r.phase === 'post') ?? null,
    retention: results.find(r => r.phase === 'retention') ?? null,
    // practice 只作历史记录，不进入三点曲线；补键仅为满足 QuizPhase 的穷尽类型。
    practice: results.find(r => r.phase === 'practice') ?? null,
  };
}

/** 7 日留存窗口：从 post 落盘时间起算；无 post 返回 null */
export function retentionCountdown(
  post: SjtResult | null,
  now: number = Date.now(),
): { daysLeft: number; due: boolean } | null {
  if (!post) return null;
  const gap = 7 * 24 * 60 * 60 * 1000;
  const left = post.at + gap - now;
  return { daysLeft: Math.max(0, Math.ceil(left / (24 * 60 * 60 * 1000))), due: left <= 0 };
}
