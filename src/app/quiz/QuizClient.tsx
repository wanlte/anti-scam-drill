'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Home } from 'lucide-react';
import type { QuizPhase, SjtResult } from '@/lib/types';
import { SJT_QUESTIONS } from '@/data/sjtQuestions';
import { buildQuiz, gradeQuiz, type BuiltQuiz, type QuizAnswer, type QuizGrade } from '@/lib/quiz/engine';
import { saveQuizResult, getLatestResult } from '@/lib/quiz/storage';

const PHASE_COPY: Record<QuizPhase, { title: string; subtitle: string }> = {
  pre: { title: '反诈能力前测', subtitle: '训练前的基线水平，每次随机 10 道情境题，约 3 分钟' },
  post: { title: '训练后测', subtitle: '看看完整演练后，你的判断力提升了多少' },
  retention: { title: '7 天留存测验', subtitle: '一周后复测，检验这些防守本能是否真的留下来了' },
};

type Stage = 'intro' | 'answering' | 'done';

export function QuizClient({ phase }: { phase: QuizPhase }) {
  const [stage, setStage] = useState<Stage>('intro');
  const [quiz, setQuiz] = useState<BuiltQuiz | null>(null);
  const [current, setCurrent] = useState(0);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [grade, setGrade] = useState<QuizGrade | null>(null);
  const [preResult, setPreResult] = useState<SjtResult | null>(null);

  const copy = PHASE_COPY[phase];

  function start() {
    const built = buildQuiz(SJT_QUESTIONS, 10);
    setQuiz(built);
    setCurrent(0);
    setPicked({});
    setGrade(null);
    setStage('answering');
  }

  function choose(optionIndex: number) {
    if (!quiz) return;
    const qid = quiz.questions[current].id;
    setPicked(prev => ({ ...prev, [qid]: optionIndex }));
  }

  function next() {
    if (!quiz) return;
    if (current < quiz.questions.length - 1) {
      setCurrent(c => c + 1);
    } else {
      const answers: QuizAnswer[] = quiz.questions.map(q => ({
        questionId: q.id,
        optionIndex: picked[q.id] ?? -1,
      }));
      const result = gradeQuiz(quiz, answers);
      const saved: SjtResult = {
        phase,
        score: result.score,
        total: result.total,
        at: Date.now(),
        questionIds: quiz.questions.map(q => q.id),
      };
      saveQuizResult(saved);
      setPreResult(getLatestResult('pre'));
      setGrade(result);
      setStage('done');
    }
  }

  // ========= 介绍页 =========
  if (stage === 'intro') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 md:py-16">
        <div className="rounded-card border border-border bg-card p-8 space-y-5 shadow-soft">
          <div className="text-xs text-muted-foreground">SJT 情景判断测验</div>
          <h1 className="text-2xl font-semibold tracking-tight">{copy.title}</h1>
          <p className="text-muted-foreground text-sm leading-6">{copy.subtitle}</p>
          <ul className="text-sm text-muted-foreground space-y-2 leading-6">
            <li>· 每题是一条你可能真实收到的消息或接到的电话</li>
            <li>· 4 个应对选项没有绝对对错，但防守质量不同，分值 0-3 分</li>
            <li>· 题库共 {SJT_QUESTIONS.length} 题，每次随机 10 题并覆盖 10 类风险信号；选项顺序随机</li>
          </ul>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={start}
              className="inline-flex items-center gap-2 rounded-control bg-primary px-6 py-2.5 text-primary-foreground font-medium shadow-primary transition hover:bg-primary-dark"
            >
              开始测验
              <ArrowRight className="h-4 w-4" />
            </button>
            <Link
              href="/"
              className="inline-flex items-center rounded-control border border-border px-6 py-2.5 text-sm text-foreground/80 transition hover:bg-muted hover:text-foreground"
            >
              暂时跳过
            </Link>
          </div>
          {phase === 'pre' && (
            <p className="text-xs text-muted-foreground">跳过前测将无法在报告页看到训练前后的能力提升幅度。</p>
          )}
        </div>
      </div>
    );
  }

  // ========= 结果页 =========
  if (stage === 'done' && quiz && grade) {
    const improvement = phase === 'post' && preResult
      ? grade.percent - Math.round((preResult.score / preResult.total) * 100)
      : null;
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 space-y-6">
        <div className="rounded-card border border-border bg-card p-8 text-center space-y-3 shadow-soft">
          <div className="text-xs text-muted-foreground">{copy.title} · 结果</div>
          <div className="text-5xl font-semibold tabular-nums tracking-tight text-primary">
            {grade.percent}<span className="text-2xl text-foreground/70">分</span>
          </div>
          <div className="text-sm text-muted-foreground">答对质量得分 {grade.score} / 满分 {grade.total}</div>
          {improvement !== null && (
            <div className={`inline-flex items-center rounded-tag px-3 py-1 text-xs font-medium ${
              improvement >= 0 ? 'bg-safe-soft text-safe' : 'bg-warning-soft text-warning'
            }`}>
              {improvement >= 0 ? `较前测提升 ${improvement} 分 ↑` : `较前测变化 ${improvement} 分`}
            </div>
          )}
        </div>

        <h2 className="text-lg font-semibold tracking-tight">逐题解析</h2>
        <div className="space-y-3">
          {quiz.questions.map((q, i) => {
            const detail = grade.details[i];
            const chosen = detail.chosenIndex >= 0 ? q.shuffledOptions[detail.chosenIndex] : null;
            const best = [...q.shuffledOptions].sort((a, b) => b.score - a.score)[0];
            return (
              <div key={q.id} className="rounded-card border border-border bg-card p-5 space-y-2 transition hover:shadow-soft">
                <div className="text-sm font-medium">第 {i + 1} 题 · 得分 {detail.gained}/{detail.maxScore}</div>
                <div className="text-sm text-foreground/80 leading-6">{q.stem}</div>
                {chosen && (
                  <div className={`text-sm rounded-control px-3 py-2 leading-6 ${
                    detail.chosenScore === 3 ? 'bg-safe-soft text-safe' : 'bg-warning-soft text-warning'
                  }`}>
                    你的选择：{chosen.text}
                  </div>
                )}
                {detail.chosenScore < 3 && (
                  <div className="text-sm rounded-control px-3 py-2 bg-muted text-foreground/80 leading-6">
                    更稳的应对：{best.text}
                  </div>
                )}
                <div className="text-xs text-muted-foreground leading-5">{q.explain}</div>
                <div className="text-xs text-muted-foreground/70">理论依据：{q.theorySource}</div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-3">
          <Link href="/" className="inline-flex items-center gap-2 rounded-control bg-primary px-6 py-2.5 text-primary-foreground font-medium shadow-primary transition hover:bg-primary-dark">
            <Home className="h-4 w-4" />
            返回首页
          </Link>
          <Link href="/scenarios" className="inline-flex items-center gap-2 rounded-control border border-border px-6 py-2.5 text-sm text-foreground/80 transition hover:bg-muted hover:text-foreground">
            去做演练
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  // ========= 答题页 =========
  if (!quiz) return null;
  const question = quiz.questions[current];
  const pickedIndex = picked[question.id] ?? -1;
  const isLast = current === quiz.questions.length - 1;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6">
        <div className="flex justify-between text-xs text-muted-foreground mb-2">
          <span>{copy.title}</span>
          <span className="tabular-nums">{current + 1} / {quiz.questions.length}</span>
        </div>
        <div className="h-1.5 rounded-tag bg-muted overflow-hidden">
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${((current + 1) / quiz.questions.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="rounded-card border border-border bg-card p-6 space-y-5 shadow-soft">
        <div className="text-base leading-7 font-medium text-foreground/90">{question.stem}</div>
        <div className="space-y-2.5">
          {question.shuffledOptions.map((opt, idx) => (
            <button
              key={idx}
              onClick={() => choose(idx)}
              className={`w-full text-left rounded-control border px-4 py-3 text-sm leading-6 transition-colors ${
                pickedIndex === idx
                  ? 'border-primary bg-primary-soft ring-2 ring-primary/20'
                  : 'border-border hover:bg-muted'
              }`}
            >
              {opt.text}
            </button>
          ))}
        </div>
        <div className="flex justify-end">
          <button
            onClick={next}
            disabled={pickedIndex < 0}
            className="inline-flex items-center gap-2 rounded-control bg-primary px-6 py-2 text-sm text-primary-foreground font-medium shadow-primary transition hover:bg-primary-dark disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
          >
            {isLast ? '提交测验' : '下一题'}
            {!isLast && <ArrowRight className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
