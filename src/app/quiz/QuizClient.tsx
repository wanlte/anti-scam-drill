'use client';

import { useState } from 'react';
import { useMountState } from '@/lib/hooks/useMountState';
import Link from 'next/link';
import { DEFAULT_QUIZ_COUNT } from '@/lib/quiz/engine';
import { loadQuizResults } from '@/lib/quiz/storage';
import { percentOf, scoreBySignal, weakestSignal } from '@/lib/quiz/summary';
import { SIGNALS, SIGNAL_MAP } from '@/data/signals';
import { Button, buttonClass } from '@/components/ui/button';
import { NightCard } from '@/components/ui/night-card';
import { Disclosure } from '@/components/ui/disclosure';
import { Empty } from '@/components/ui/empty';
import { Badge } from '@/components/ui/badge';
import { Stat } from '@/components/ui/stat';
import { QuizRunner, type QuizCompletion } from '@/components/quiz/quiz-runner';
import type { SjtResult } from '@/lib/types';

export function QuizClient() {
  const [mode, setMode] = useState<'intro' | 'answering' | 'done'>('intro');
  const [completion, setCompletion] = useState<QuizCompletion | null>(null);
  const [storedPre] = useMountState<SjtResult | null>(
    () => loadQuizResults().find(r => r.phase === 'pre') ?? null,
    null,
  );

  const result = completion?.result ?? storedPre;
  const percent = percentOf(result);

  if (mode === 'done' && completion) {
    const { quiz, grade } = completion;
    const weak = weakestSignal(completion.result);
    const groups = scoreBySignal(quiz, grade);
    return (
      <NightCard eyebrow="测试卷结果" title="这一卷，量出了你的底">
          <div className="flex flex-wrap items-end gap-8">
            <Stat label="测试卷得分" value={percent ?? 0} unit="%" tone="gold" />
            <Stat label="得分 / 满分" value={`${completion.result.score} / ${completion.result.total}`} />
          </div>
          {weak && (
            <p className="mt-3 text-sm text-[var(--moon)]">
              最钝的一格：<span className="text-[var(--gold)]">{SIGNAL_MAP[weak.signalId].label}</span>
              <span className="ml-1 text-[var(--moon-dim)]">
                （{weak.gained}/{weak.max}）
              </span>
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/train" className={buttonClass({ variant: 'primary', size: 'md' })}>
              打这一剂
            </Link>
            <Link href="/scorecard" className={buttonClass({ variant: 'outline', size: 'md' })}>
              去复盘
            </Link>
          </div>
          <div className="mt-5 border-t border-[var(--night-line)] pt-1">
            <Disclosure
              items={[
                {
                  id: 'quiz-groups',
                  title: '看十格分组分',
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
                              {isWeak && <Badge tone="gold" className="ml-2">最钝</Badge>}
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
                    title: `第 ${i + 1} 题 · 得分 ${d?.gained ?? 0}/3`,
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

  if (mode === 'answering') {
    return (
      <QuizRunner
        phase="pre"
        label="测试卷"
        onComplete={payload => {
          setCompletion(payload);
          setMode('done');
        }}
      />
    );
  }

  // intro：若已做过前测，一卷终身，不再重测
  if (storedPre) {
    return (
      <Empty
        title="测试卷已交，这一卷只量一次"
        description="前测用来定你的起点，重测会让「变强了多少」说不清。"
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/scorecard" className={buttonClass({ variant: 'primary', size: 'md' })}>
              看我的复盘
            </Link>
            <Link href="/train" className={buttonClass({ variant: 'outline', size: 'md' })}>
              直接开练
            </Link>
          </div>
        }
      />
    );
  }

  return (
    <NightCard eyebrow="约 3 分钟 · 10 题" title="一张卷，量出你的起点">
      <p className="type-lead">
        每题是一个真实会遇上的瞬间。选出你真会做的那个动作，交卷立刻出分。
      </p>
      <div className="mt-6">
        <Button variant="primary" size="md" onClick={() => setMode('answering')}>
          开始测试卷（{DEFAULT_QUIZ_COUNT} 题）
        </Button>
      </div>
    </NightCard>
  );
}
