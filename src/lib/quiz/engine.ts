import type { SjtQuestion, SjtOption } from '@/lib/types';

// SJT 测验引擎（WP12）——纯函数、同构、可单测。
// 职责：从题库抽题组卷、选项乱序、评分。不碰 localStorage 与 DOM。

export interface BuiltQuestion extends SjtQuestion {
  shuffledOptions: SjtOption[];
}

export interface BuiltQuiz {
  questions: BuiltQuestion[];
}

export interface QuizAnswer {
  questionId: string;
  /** shuffledOptions 中的下标 */
  optionIndex: number;
}

export interface GradedQuestion {
  questionId: string;
  chosenIndex: number;
  chosenScore: number;
  gained: number;
  maxScore: number;
}

export interface QuizGrade {
  score: number;
  total: number;
  /** 0-100 百分比 */
  percent: number;
  details: GradedQuestion[];
}

export const DEFAULT_QUIZ_COUNT = 8;
const MAX_SCORE_PER_QUESTION = 3;

// 确定性伪随机（mulberry32）：同 seed 同结果，测试与复盘可复现
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(input: readonly T[], rand: () => number): T[] {
  const arr = [...input];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * 组卷：从题库随机抽 count 题，并打乱每题选项顺序。
 * 不传 seed 时用时间戳，每次组卷不同。
 */
export function buildQuiz(
  bank: readonly SjtQuestion[],
  count: number = DEFAULT_QUIZ_COUNT,
  seed?: number,
): BuiltQuiz {
  const rand = mulberry32(seed ?? Date.now() >>> 0);
  const picked = shuffle(bank, rand).slice(0, Math.min(count, bank.length));
  const questions = picked.map(q => ({
    ...q,
    shuffledOptions: shuffle(q.options, rand),
  }));
  return { questions };
}

/** 评分：answers 与组卷按 questionId 对齐 */
export function gradeQuiz(quiz: BuiltQuiz, answers: readonly QuizAnswer[]): QuizGrade {
  const answerMap = new Map(answers.map(a => [a.questionId, a.optionIndex]));
  const details: GradedQuestion[] = [];
  let score = 0;

  for (const q of quiz.questions) {
    const chosenIndex = answerMap.get(q.id) ?? -1;
    const chosen = chosenIndex >= 0 ? q.shuffledOptions[chosenIndex] : undefined;
    const chosenScore = chosen?.score ?? 0;
    score += chosenScore;
    details.push({
      questionId: q.id,
      chosenIndex,
      chosenScore,
      gained: chosenScore,
      maxScore: MAX_SCORE_PER_QUESTION,
    });
  }

  const total = quiz.questions.length * MAX_SCORE_PER_QUESTION;
  return {
    score,
    total,
    percent: total === 0 ? 0 : Math.round((score / total) * 100),
    details,
  };
}
