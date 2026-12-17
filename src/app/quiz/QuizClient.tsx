'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useMountState } from '@/lib/hooks/useMountState';
import { loadQuizResults } from '@/lib/quiz/storage';
import { findValidBaseline } from '@/lib/quiz/baseline';
import { percentOf, scoreBySignal, weakestSignal } from '@/lib/quiz/summary';
import { SIGNALS, SIGNAL_MAP } from '@/data/signals';
import { Button, buttonClass } from '@/components/ui/button';
import { NightCard } from '@/components/ui/night-card';
import { Disclosure } from '@/components/ui/disclosure';
import { Stat } from '@/components/ui/stat';
import { QuizRunner, type QuizCompletion } from '@/components/quiz/quiz-runner';
import { ExamCover } from '@/components/quiz/ExamCover';
import type { QuizPhase, SjtResult } from '@/lib/types';
import './quiz-cover.css';

type Mode = 'intro' | 'answering' | 'done';
type PaperPhase = Extract<QuizPhase, 'pre' | 'practice'>;

const RESULT_DISCLAIMER = '样卷示意 · 非本人成绩';

export function QuizClient() {
  const [mode, setMode] = useState<Mode>('intro');
  const [paperPhase, setPaperPhase] = useState<PaperPhase>('pre');
  const [completion, setCompletion] = useState<QuizCompletion | null>(null);
  const [results, setResults] = useMountState<SjtResult[]>(loadQuizResults, []);
  const stageRef = useRef<HTMLDivElement>(null);

  // 派生值：旧题库前测不算有效基线，封面保持未启封；不改写任何历史记录。
  const baseline = findValidBaseline(results);
  const opened = baseline !== null;

  useEffect(() => {
    if (mode === 'intro') return;
    const node = stageRef.current;
    if (!node) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    const target = node.querySelector<HTMLElement>('[data-quiz-question], [data-quiz-focus]') ?? node;
    target.focus({ preventScroll: true });
  }, [mode]);

  function startPaper(phase: PaperPhase) {
    setPaperPhase(phase);
    setCompletion(null);
    setMode('answering');
  }

  function showBaseline() {
    setPaperPhase('pre');
    setCompletion(null);
    setMode('done');
  }

  function backToCover() {
    setCompletion(null);
    setMode('intro');
  }

  if (mode === 'intro') {
    return (
      <ExamCover
        opened={opened}
        onStart={() => startPaper('pre')}
        onViewResult={showBaseline}
        onPractice={() => startPaper('practice')}
      />
    );
  }

  return (
    <div ref={stageRef} tabIndex={-1} className="flex flex-col gap-5 outline-none">
      {mode === 'answering' && (
        <QuizRunner
          phase={paperPhase}
          label={paperPhase === 'practice' ? '练手中' : '测试中'}
          onComplete={payload => {
            setCompletion(payload);
            // 交卷后立刻刷新派生基线，返回封面时新卷呈「已启封」态。
            setResults(loadQuizResults());
            setMode('done');
          }}
        />
      )}

      {mode === 'done' && completion && (
        <CompletedResult completion={completion} practice={paperPhase === 'practice'} onBack={backToCover} />
      )}
      {mode === 'done' && !completion && baseline && (
        <ArchivedResult
          result={baseline}
          onRetake={() => startPaper('pre')}
          onBack={backToCover}
        />
      )}
    </div>
  );
}

/** 刚交卷：保留逐题解析与逐信号分组分（测试卷节奏，交卷后统一出分）。 */
function CompletedResult({
  completion,
  practice,
  onBack,
}: {
  completion: QuizCompletion;
  practice: boolean;
  onBack: () => void;
}) {
  const { quiz, grade, result } = completion;
  const weak = weakestSignal(result);
  const groups = scoreBySignal(quiz, grade);
  const percent = percentOf(result);

  return (
    <NightCard
      eyebrow={practice ? '练习结果 · 不改首次成绩' : '测试结果'}
      title="这一卷，你识破了几个"
    >
      <div data-quiz-focus tabIndex={-1} className="outline-none">
        <div className="flex flex-wrap items-end gap-8">
          <Stat label="识别准确率" value={percent ?? 0} unit="%" tone="gold" />
          <Stat label="得分" value={`${result.score} / ${result.total}`} />
        </div>
        {weak && (
          <p className="mt-3 text-sm text-[var(--moon)]">
            最需要补的一课：<span className="text-[var(--gold)]">{SIGNAL_MAP[weak.signalId].label}</span>
            <span className="ml-1 text-[var(--moon-dim)]">（{weak.gained}/{weak.max}）</span>
          </p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href="/train" className={buttonClass({ variant: 'primary', size: 'md' })}>
            去练这一格 →
          </Link>
          <Button variant="text" size="md" onClick={onBack}>
            返回封面
          </Button>
          <Link href="/scorecard" className={buttonClass({ variant: 'text', size: 'md' })}>
            看成绩单
          </Link>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[var(--moon-faint)]">
          首次成绩已记下，之后的练习不会覆盖它。
        </p>
        <p className="mt-2 text-xs leading-relaxed text-[var(--moon-faint)]">{RESULT_DISCLAIMER}</p>
      </div>
      <div className="mt-5 border-t border-[var(--night-line)] pt-1">
        <Disclosure
          items={[
            {
              id: 'quiz-groups',
              title: '看各类风险得分',
              content: (
                <div className="grid grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-3">
                  {SIGNALS.map(s => {
                    const g = groups[s.id];
                    if (!g) return null;
                    const isWeak = weak?.signalId === s.id;
                    return (
                      <div
                        key={s.id}
                        className="flex items-baseline justify-between gap-2 border-b border-[var(--night-line)] pb-1.5 text-sm"
                      >
                        <span className={isWeak ? 'text-[var(--gold)]' : 'text-[var(--moon-dim)]'}>
                          {s.label}
                        </span>
                        <span className="tabular font-mono text-xs text-[var(--moon-dim)]">
                          {g.gained}/{g.max}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ),
            },
            ...quiz.questions.map((q, i) => {
              const d = grade.details.find(item => item.questionId === q.id);
              return {
                id: q.id,
                title: `第 ${i + 1} 题 · 得 ${d?.gained ?? 0} 分`,
                content: (
                  <div className="flex flex-col gap-2 text-sm text-[var(--moon-dim)]">
                    <p className="text-[var(--moon)]">{q.explain}</p>
                    <p>
                      理论依据：<span className="text-[var(--moon-dim)]">{q.theorySource}</span>
                    </p>
                  </div>
                ),
              };
            }),
          ]}
        />
      </div>
    </NightCard>
  );
}

/** 点击已归档封面：展示本地有效 pre 基线（只读记录，不含逐题解析）。 */
function ArchivedResult({
  result,
  onRetake,
  onBack,
}: {
  result: SjtResult;
  onRetake: () => void;
  onBack: () => void;
}) {
  const percent = percentOf(result);
  const weak = weakestSignal(result);
  return (
    <NightCard eyebrow="测试结果 · 已存" title="这一卷，你识破了几个">
      <div data-quiz-focus tabIndex={-1} className="outline-none">
        <div className="flex flex-wrap items-end gap-8">
          <Stat label="识别准确率" value={percent ?? 0} unit="%" tone="gold" />
          <Stat label="得分" value={`${result.score} / ${result.total}`} />
        </div>
        {weak && (
          <p className="mt-3 text-sm text-[var(--moon)]">
            最需要补的一课：<span className="text-[var(--gold)]">{SIGNAL_MAP[weak.signalId].label}</span>
            <span className="ml-1 text-[var(--moon-dim)]">（{weak.gained}/{weak.max}）</span>
          </p>
        )}
        <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-3">
          {SIGNALS.map(s => {
            const g = result.signalScores?.[s.id];
            if (!g) return null;
            return (
              <div key={s.id} className="flex items-baseline justify-between gap-2 border-b border-[var(--night-line)] pb-1.5 text-sm">
                <span className="text-[var(--moon-dim)]">{s.label}</span>
                <span className="tabular font-mono text-xs text-[var(--moon-dim)]">{g.gained}/{g.max}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-[var(--moon-faint)]">
          这是本机存下的首次成绩，逐题解析要在新交卷后才有。
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href="/train" className={buttonClass({ variant: 'primary', size: 'md' })}>
            去练这一格 →
          </Link>
          <Button variant="text" size="md" onClick={onRetake}>
            重测一次
          </Button>
          <Button variant="text" size="md" onClick={onBack}>
            返回封面
          </Button>
          <Link href="/scorecard" className={buttonClass({ variant: 'text', size: 'md' })}>
            看成绩单
          </Link>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[var(--moon-faint)]">{RESULT_DISCLAIMER}</p>
      </div>
    </NightCard>
  );
}
