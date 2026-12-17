'use client';

import { useId, useMemo, useState } from 'react';
import {
  buildQuiz,
  gradeQuiz,
  DEFAULT_QUIZ_COUNT,
  type BuiltQuiz,
  type QuizAnswer,
  type QuizGrade,
} from '@/lib/quiz/engine';
import { saveQuizResult } from '@/lib/quiz/storage';
import { scoreBySignal } from '@/lib/quiz/summary';
import { IDENTIFICATION_QUESTIONS } from '@/data/identificationQuestions';
import { Button } from '@/components/ui/button';
import { NightCard } from '@/components/ui/night-card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { RadioCards } from '@/components/ui/radio-cards';
import { CheckboxCards } from '@/components/ui/checkbox-cards';
import type { QuizPhase, SjtQuestion, SjtResult } from '@/lib/types';

export interface QuizCompletion {
  quiz: BuiltQuiz;
  grade: QuizGrade;
  result: SjtResult;
}

interface QuizRunnerProps {
  phase: QuizPhase;
  /** 题目外壳的标签，如「测试中」「后测」 */
  label: string;
  onComplete: (completion: QuizCompletion) => void;
  /**
   * 题库：默认 56 题识别题库（/quiz 前测与再练）。
   * scorecard 的 post / retention 必须显式传 SJT_QUESTIONS，保持前后测同一把尺。
   */
  bank?: readonly SjtQuestion[];
}

/** 答题器主体：ProgressBar + RadioCards/CheckboxCards。pre / practice 与 scorecard 内嵌共用。 */
export function QuizRunner({ phase, label, onComplete, bank = IDENTIFICATION_QUESTIONS }: QuizRunnerProps) {
  const [quiz] = useState<BuiltQuiz>(() => buildQuiz(bank, DEFAULT_QUIZ_COUNT));
  const [index, setIndex] = useState(0);
  // 统一存成下标数组：单选 1 项、多选 N 项；旧 SJT 题库缺省按单选处理。
  const [answers, setAnswers] = useState<Record<string, number[]>>({});
  const [announcement, setAnnouncement] = useState('');
  const reasonId = useId();

  const total = quiz.questions.length;
  const current = quiz.questions[index];
  const selected = answers[current.id] ?? [];
  const isMultiple = current.kind === 'multiple';
  const hasSelection = selected.length > 0;
  const isLast = index === total - 1;
  const allAnswered = useMemo(
    () => quiz.questions.every(q => (answers[q.id]?.length ?? 0) > 0),
    [quiz.questions, answers],
  );
  const skipped = quiz.questions.filter(q => (answers[q.id]?.length ?? 0) === 0).length;
  const reason = isLast
    ? skipped > 0 ? `还有 ${skipped} 题没选，交不了卷` : ''
    : !hasSelection ? '先选一项再继续' : '';

  function goTo(next: number) {
    const target = Math.min(total - 1, Math.max(0, next));
    setIndex(target);
    setAnnouncement(`第 ${target + 1} / ${total} 题：${quiz.questions[target].stem}`);
  }

  function finish() {
    const payload: QuizAnswer[] = quiz.questions.map(q => {
      const picked = answers[q.id] ?? [];
      return q.kind === 'multiple'
        ? { questionId: q.id, optionIndices: picked }
        : { questionId: q.id, optionIndex: picked[0] ?? 0 };
    });
    const grade = gradeQuiz(quiz, payload);
    const result: SjtResult = {
      phase,
      score: grade.score,
      total: grade.total,
      at: Date.now(),
      questionIds: quiz.questions.map(q => q.id),
      signalScores: scoreBySignal(quiz, grade),
    };
    saveQuizResult(result);
    setAnnouncement(`已交卷，得分 ${grade.score} / ${grade.total}`);
    onComplete({ quiz, grade, result });
  }

  return (
    <div className="flex flex-col gap-5">
      <ProgressBar
        current={index}
        total={total}
        label={label}
        valueText={`第 ${index + 1} / ${total} 题`}
      />
      {/* 切题/交卷的读屏播报；视觉上隐藏，不改变试卷节奏。 */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
      <NightCard pad={24} eyebrow={`第 ${index + 1} / ${total} 题`}>
        <p className="mb-2 text-xs tracking-wide text-[var(--moon-faint)]">
          {isMultiple ? '可多选，选出所有有风险的话。' : '四选一，找出风险最高的一段。'}
        </p>
        <p data-quiz-question className="type-lead text-[var(--moon)]">{current.stem}</p>
        {isMultiple ? (
          <CheckboxCards
            className="mt-5"
            label={current.stem}
            values={selected.map(String)}
            onChange={values => setAnswers(prev => ({ ...prev, [current.id]: values.map(Number) }))}
            options={current.shuffledOptions.map((opt, i) => ({
              value: String(i),
              label: opt.text,
            }))}
          />
        ) : (
          <RadioCards
            className="mt-5"
            label={current.stem}
            value={selected[0] === undefined ? undefined : String(selected[0])}
            onChange={value => setAnswers(prev => ({ ...prev, [current.id]: [Number(value)] }))}
            options={current.shuffledOptions.map((opt, i) => ({
              value: String(i),
              label: opt.text,
            }))}
          />
        )}
      </NightCard>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="text"
          size="sm"
          disabled={index === 0}
          aria-disabled={index === 0}
          aria-describedby={index === 0 ? reasonId : undefined}
          onClick={() => goTo(index - 1)}
        >
          上一题
        </Button>
        {isLast ? (
          <Button
            variant="primary"
            size="md"
            disabled={!allAnswered}
            aria-disabled={!allAnswered}
            aria-describedby={reasonId}
            onClick={finish}
          >
            交卷
          </Button>
        ) : (
          <Button
            variant="primary"
            size="md"
            disabled={!hasSelection}
            aria-disabled={!hasSelection}
            aria-describedby={reasonId}
            onClick={() => goTo(index + 1)}
          >
            下一题
          </Button>
        )}
      </div>
      <p id={reasonId} className="min-h-4 text-xs text-[var(--moon-faint)]">
        {reason || (index === 0 ? '这是第一题' : '')}
      </p>
    </div>
  );
}
