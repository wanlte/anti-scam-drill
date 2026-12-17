import type { SjtQuestion, SjtOption } from '@/lib/types';

// SJT 测验引擎（WP12）——纯函数、同构、可单测。
// 职责：从题库抽题组卷、选项乱序、评分。不碰 localStorage 与 DOM。

export interface BuiltQuestion extends SjtQuestion {
  shuffledOptions: SjtOption[];
}

export interface BuiltQuiz {
  questions: BuiltQuestion[];
}

/**
 * 作答载荷：单选沿用 optionIndex（旧调用零改动），多选传 optionIndices。
 * shuffledOptions 中的下标；选项乱序不改变 score 语义。
 */
export type QuizAnswer = {
  questionId: string;
} & (
  | { optionIndex: number; optionIndices?: never }
  | { optionIndex?: never; optionIndices: number[] }
);

export interface GradedQuestion {
  questionId: string;
  /** 单选为所选下标；多选为首个所选下标（保留旧读侧语义） */
  chosenIndex: number;
  /** 多选时为全部所选下标 */
  chosenIndices?: number[];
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

export const DEFAULT_QUIZ_COUNT = 10;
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
  const target = Math.max(0, Math.min(Math.floor(count), bank.length));

  // 先按风险类型各抽 1 题，避免同一份试卷集中在少数话术；
  // 题量少于类型数时随机选类型，某类不足则由剩余题池补齐。
  const groups = new Map<string, SjtQuestion[]>();
  for (const q of bank) {
    const group = groups.get(q.signalId) ?? [];
    group.push(q);
    groups.set(q.signalId, group);
  }

  const picked: SjtQuestion[] = [];
  const pickedIds = new Set<string>();
  const signalOrder = shuffle([...groups.keys()], rand);
  for (const signalId of signalOrder) {
    if (picked.length >= target) break;
    const candidate = shuffle(groups.get(signalId) ?? [], rand)[0];
    if (candidate) {
      picked.push(candidate);
      pickedIds.add(candidate.id);
    }
  }

  if (picked.length < target) {
    const rest = shuffle(bank.filter(q => !pickedIds.has(q.id)), rand);
    picked.push(...rest.slice(0, target - picked.length));
  }

  // 选项对象整体乱序，score 随对象移动；多选题的正确项由 score > 0 标记，
  // 因此下标变化不影响 answer 映射（kind 也随题目展开保留）。
  const questions = picked.map(q => ({
    ...q,
    shuffledOptions: shuffle(q.options, rand),
  }));
  return { questions };
}

/** 评分：answers 与组卷按 questionId 对齐；单选满分 3，多选按比例折算仍满分 3。 */
export function gradeQuiz(quiz: BuiltQuiz, answers: readonly QuizAnswer[]): QuizGrade {
  const answerMap = new Map<string, number[]>();
  for (const answer of answers) {
    const raw = answer.optionIndices ?? (answer.optionIndex === undefined ? [] : [answer.optionIndex]);
    // 去重并丢弃越界下标，防止重复勾选多选同一项造成刷分。
    const indices = [...new Set(raw)].filter(i => Number.isInteger(i) && i >= 0);
    answerMap.set(answer.questionId, indices);
  }

  const details: GradedQuestion[] = [];
  let score = 0;

  for (const q of quiz.questions) {
    const indices = (answerMap.get(q.id) ?? []).filter(i => i < q.shuffledOptions.length);
    const chosenIndex = indices[0] ?? -1;

    if (q.kind === 'multiple') {
      const correctCount = q.shuffledOptions.filter(o => o.score > 0).length;
      const hits = indices.reduce((n, i) => n + (q.shuffledOptions[i].score > 0 ? 1 : 0), 0);
      const wrong = indices.length - hits;
      const gained = correctCount === 0
        ? 0
        : Math.max(
            0,
            Math.min(
              MAX_SCORE_PER_QUESTION,
              Math.round((MAX_SCORE_PER_QUESTION * (hits - wrong)) / correctCount),
            ),
          );
      score += gained;
      details.push({
        questionId: q.id,
        chosenIndex,
        chosenIndices: indices,
        chosenScore: gained,
        gained,
        maxScore: MAX_SCORE_PER_QUESTION,
      });
      continue;
    }

    // 单选（含未声明 kind 的旧 SJT 题库）：沿用原逻辑，行为零变化。
    const chosenScore = q.shuffledOptions[chosenIndex]?.score ?? 0;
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
