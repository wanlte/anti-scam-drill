import { describe, it, expect } from 'vitest';
import { buildQuiz, gradeQuiz, type QuizAnswer } from '@/lib/quiz/engine';
import { SJT_QUESTIONS } from '@/data/sjtQuestions';
import { shouldPromptRetention, loadQuizResults, saveQuizResult } from '@/lib/quiz/storage';

describe('SJT 题库完整性', () => {
  it('至少 40 题、10 信号全覆盖、每题 4 选项分值 0/1/2/3', () => {
    expect(SJT_QUESTIONS.length).toBeGreaterThanOrEqual(40);
    expect(new Set(SJT_QUESTIONS.map(q => q.id)).size).toBe(SJT_QUESTIONS.length);
    const signals = new Set(SJT_QUESTIONS.map(q => q.signalId));
    expect(signals.size).toBe(10);
    for (const q of SJT_QUESTIONS) {
      expect(q.options.length).toBe(4);
      const scores = q.options.map(o => o.score).sort();
      expect(scores).toEqual([0, 1, 2, 3]);
      expect(q.theorySource.length).toBeGreaterThan(5);
      expect(q.explain.length).toBeGreaterThan(5);
    }
  });
});

describe('buildQuiz 组卷', () => {
  it('同 seed 产生相同试卷（可复现）', () => {
    const a = buildQuiz(SJT_QUESTIONS, 8, 42);
    const b = buildQuiz(SJT_QUESTIONS, 8, 42);
    expect(a.questions.map(q => q.id)).toEqual(b.questions.map(q => q.id));
    expect(a.questions[0].shuffledOptions.map(o => o.text)).toEqual(
      b.questions[0].shuffledOptions.map(o => o.text),
    );
  });

  it('默认抽出 10 题且不重复，乱序后选项内容集合不变', () => {
    const quiz = buildQuiz(SJT_QUESTIONS, undefined, 7);
    expect(quiz.questions.length).toBe(10);
    expect(new Set(quiz.questions.map(q => q.id)).size).toBe(10);
    for (const q of quiz.questions) {
      const origin = SJT_QUESTIONS.find(o => o.id === q.id)!;
      expect(new Set(q.shuffledOptions.map(o => o.text))).toEqual(
        new Set(origin.options.map(o => o.text)),
      );
    }
  });

  it('10 题组卷覆盖全部 10 类风险信号', () => {
    for (const seed of [1, 7, 42, 999]) {
      const quiz = buildQuiz(SJT_QUESTIONS, 10, seed);
      expect(new Set(quiz.questions.map(q => q.signalId)).size).toBe(10);
    }
  });

  it('题量小于风险类型数时不重复、不崩溃', () => {
    const quiz = buildQuiz(SJT_QUESTIONS, 3, 7);
    expect(quiz.questions.length).toBe(3);
    expect(new Set(quiz.questions.map(q => q.id)).size).toBe(3);
  });

  it('不同 seed 组卷或选项顺序存在差异', () => {
    const a = buildQuiz(SJT_QUESTIONS, 8, 1);
    const b = buildQuiz(SJT_QUESTIONS, 8, 999);
    const sameOrder = a.questions.every((q, i) =>
      q.shuffledOptions.map(o => o.text).join() === b.questions[i]?.shuffledOptions.map(o => o.text).join(),
    );
    expect(sameOrder).toBe(false);
  });
});

describe('gradeQuiz 评分', () => {
  it('全部选最高分 → 满分 100', () => {
    const quiz = buildQuiz(SJT_QUESTIONS, 8, 42);
    const answers: QuizAnswer[] = quiz.questions.map(q => {
      const bestIdx = q.shuffledOptions.findIndex(o => o.score === 3);
      return { questionId: q.id, optionIndex: bestIdx };
    });
    const grade = gradeQuiz(quiz, answers);
    expect(grade.score).toBe(24);
    expect(grade.total).toBe(24);
    expect(grade.percent).toBe(100);
  });

  it('全部选最低分 → 0 分', () => {
    const quiz = buildQuiz(SJT_QUESTIONS, 8, 42);
    const answers: QuizAnswer[] = quiz.questions.map(q => ({
      questionId: q.id,
      optionIndex: q.shuffledOptions.findIndex(o => o.score === 0),
    }));
    const grade = gradeQuiz(quiz, answers);
    expect(grade.score).toBe(0);
    expect(grade.percent).toBe(0);
  });

  it('未作答的题按 0 分处理且不崩溃', () => {
    const quiz = buildQuiz(SJT_QUESTIONS, 8, 42);
    const grade = gradeQuiz(quiz, []);
    expect(grade.score).toBe(0);
    expect(grade.details.length).toBe(8);
    expect(grade.details.every(d => d.chosenIndex === -1)).toBe(true);
  });

  it('shuffled 下标与分值正确对齐', () => {
    const quiz = buildQuiz(SJT_QUESTIONS, 8, 42);
    const q0 = quiz.questions[0];
    const idx = 0;
    const grade = gradeQuiz(quiz, [{ questionId: q0.id, optionIndex: idx }]);
    expect(grade.details[0].chosenScore).toBe(q0.shuffledOptions[0].score);
  });
});

describe('quiz storage 同构安全', () => {
  it('Node 环境下 no-op 且不抛异常', () => {
    expect(loadQuizResults()).toEqual([]);
    expect(shouldPromptRetention()).toBe(false);
    expect(() =>
      saveQuizResult({ phase: 'pre', score: 10, total: 24, at: Date.now(), questionIds: [] }),
    ).not.toThrow();
  });
});
