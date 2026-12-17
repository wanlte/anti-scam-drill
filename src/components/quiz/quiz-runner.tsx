'use client';

import { useMemo, useState } from 'react';
import { buildQuiz, gradeQuiz, DEFAULT_QUIZ_COUNT, type BuiltQuiz, type QuizGrade } from '@/lib/quiz/engine';
import { saveQuizResult } from '@/lib/quiz/storage';
import { scoreBySignal } from '@/lib/quiz/summary';
import { SJT_QUESTIONS } from '@/data/sjtQuestions';
import { Button } from '@/components/ui/button';
import { NightCard } from '@/components/ui/night-card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { RadioCards } from '@/components/ui/radio-cards';
import type { QuizPhase, SjtResult } from '@/lib/types';

export interface QuizCompletion {
  quiz: BuiltQuiz;
  grade: QuizGrade;
  result: SjtResult;
}

interface QuizRunnerProps {
  phase: QuizPhase;
  /** 题目外壳的标签，如「测试卷」「7 日留存」 */
  label: string;
  onComplete: (completion: QuizCompletion) => void;
}

/** 答题器主体：ProgressBar + RadioCards。pre 与 scorecard 内嵌共用。 */
export function QuizRunner({ phase, label, onComplete }: QuizRunnerProps) {
  const [quiz] = useState<BuiltQuiz>(() => buildQuiz(SJT_QUESTIONS, DEFAULT_QUIZ_COUNT));
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const total = quiz.questions.length;
  const current = quiz.questions[index];
  const selected = answers[current.id];
  const isLast = index === total - 1;
  const allAnswered = useMemo(
    () => quiz.questions.every(q => answers[q.id] !== undefined),
    [quiz.questions, answers],
  );

  function finish() {
    const payload = quiz.questions.map(q => ({
      questionId: q.id,
      optionIndex: answers[q.id] ?? 0,
    }));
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
    onComplete({ quiz, grade, result });
  }

  return (
    <div className="flex flex-col gap-5">
      <ProgressBar current={index} total={total} label={label} />
      <NightCard pad={24} eyebrow={`第 ${index + 1} / ${total} 题`}>
        <p className="type-lead text-[var(--moon)]">{current.stem}</p>
        <RadioCards
          className="mt-5"
          label={current.stem}
          value={selected === undefined ? undefined : String(selected)}
          onChange={value => setAnswers(prev => ({ ...prev, [current.id]: Number(value) }))}
          options={current.shuffledOptions.map((opt, i) => ({
            value: String(i),
            label: opt.text,
          }))}
        />
      </NightCard>
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="text"
          size="sm"
          disabled={index === 0}
          onClick={() => setIndex(i => Math.max(0, i - 1))}
        >
          上一题
        </Button>
        {isLast ? (
          <Button
            variant="primary"
            size="md"
            disabled={!allAnswered}
            onClick={finish}
          >
            交卷
          </Button>
        ) : (
          <Button
            variant="primary"
            size="md"
            disabled={selected === undefined}
            onClick={() => setIndex(i => Math.min(total - 1, i + 1))}
          >
            下一题
          </Button>
        )}
      </div>
    </div>
  );
}
