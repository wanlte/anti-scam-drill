'use client';

import { useState } from 'react';
import { buildQuiz, gradeQuiz, type BuiltQuiz, type QuizGrade } from '@/lib/quiz/engine';
import { SJT_QUESTIONS } from '@/data/sjtQuestions';
import { savePracticeRecord } from '@/lib/practice/storage';
import { recordGameResult } from '@/lib/gamification/dynamicDifficulty';
import { Button } from '@/components/ui/button';
import { NightCard } from '@/components/ui/night-card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { RadioCards } from '@/components/ui/radio-cards';
import { SIGNAL_MAP } from '@/data/signals';
import type { SignalId } from '@/lib/types';

// 隔离守卫：本组件不 import @/lib/quiz/storage，绝不写 anti-scam-drill/quiz 键，
// 也不产生 QuizPhase 记录；只写 practice 桶 + 难度历史（source:'practice'）。

const PRACTICE_COUNT = 3;

export function PracticeDrill({
  signalId,
  level,
  onDone,
}: {
  signalId: SignalId;
  level: 1 | 2 | 3;
  onDone?: () => void;
}) {
  const [quiz] = useState<BuiltQuiz>(() => {
    const bank = SJT_QUESTIONS.filter(q => q.signalId === signalId);
    const picked = bank.length >= PRACTICE_COUNT ? bank : SJT_QUESTIONS;
    return buildQuiz(picked, Math.min(PRACTICE_COUNT, picked.length));
  });
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [grade, setGrade] = useState<QuizGrade | null>(null);

  const total = quiz.questions.length;
  const current = quiz.questions[index];
  const selected = answers[current.id];
  const isLast = index === total - 1;
  const allAnswered = quiz.questions.every(q => answers[q.id] !== undefined);

  function finish() {
    const payload = quiz.questions.map(q => ({
      questionId: q.id,
      optionIndex: answers[q.id] ?? 0,
    }));
    const g = gradeQuiz(quiz, payload);
    savePracticeRecord({
      id: `practice-${Date.now()}`,
      signalId,
      level,
      score: g.score,
      max: g.total,
      percent: g.percent,
      at: Date.now(),
    });
    recordGameResult(g.percent >= 60, g.score, g.total, 'practice');
    setGrade(g);
  }

  if (grade) {
    return (
      <NightCard eyebrow={`加练 · ${SIGNAL_MAP[signalId].label}`}>
        <p className="tabular font-display text-[length:var(--type-display)] leading-none text-[var(--moon)]">
          {grade.percent}%
        </p>
        <p className="mt-2 text-sm text-[var(--moon-dim)]">
          得分 {grade.score} / {grade.total}。加练只记在练习桶里，不会改动你的测试卷与成绩单分数。
        </p>
        <div className="mt-5">
          <Button variant="outline" size="sm" onClick={onDone}>
            收好，回曲线
          </Button>
        </div>
      </NightCard>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ProgressBar current={index} total={total} label="加练" />
      <NightCard pad={16}>
        <p className="text-base leading-relaxed text-[var(--moon)]">{current.stem}</p>
        <RadioCards
          className="mt-4"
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
          <Button variant="primary" size="md" disabled={!allAnswered} onClick={finish}>
            交这一组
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
