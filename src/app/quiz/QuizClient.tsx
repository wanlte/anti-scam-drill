'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowLeft, Check, Home } from 'lucide-react';
import type { QuizPhase, SjtResult } from '@/lib/types';
import { SJT_QUESTIONS } from '@/data/sjtQuestions';
import { buildQuiz, gradeQuiz, type BuiltQuiz, type QuizAnswer, type QuizGrade } from '@/lib/quiz/engine';
import { saveQuizResult, getLatestResult } from '@/lib/quiz/storage';

// 情境判断测验。三屏：说明 → 作答 → 结果。
//
// 界面语言是"一份问卷"，不是"一个测验应用"：
// 题干用宋体（读起来像案例材料），选项是被分隔线切开的一列句子而不是四张按钮卡，
// 选中只留一道朱砂竖条 + 淡朱砂底——像用红笔在选项旁边画了一道。

const PHASE_COPY: Record<QuizPhase, { title: string; subtitle: string }> = {
  pre: {
    title: '反诈能力前测',
    subtitle: '训练前的基线水平。每次从题库随机抽 10 道情境题，约 3 分钟。',
  },
  post: {
    title: '训练后测',
    subtitle: '同一套题库、同样的抽题规则，看看完整演练之后判断力到底变了多少。',
  },
  retention: {
    title: '7 天留存测验',
    subtitle: '一周后复测。这一屏测的不是"你还记不记得"，而是这些反应有没有留下来。',
  },
};

type Stage = 'intro' | 'answering' | 'done';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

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

  function back() {
    if (current > 0) setCurrent(c => c - 1);
  }

  // ========= 说明页 =========
  if (stage === 'intro') {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 md:py-16">
        <div className="max-w-[46rem]">
          <div className="type-eyebrow">SJT 情景判断测验</div>
          <h1 className="type-display mt-3">{copy.title}</h1>
          <p className="type-lead mt-4 max-w-[38rem]">{copy.subtitle}</p>

          <div className="mt-8 border-y border-border">
            <Row index="01" title="每题是一条真实会收到的消息或打来的电话">
              没有「明显一眼假」的选项。四句话读起来都像正常人会说的，区别在于它把对话推向哪里。
            </Row>
            <Row index="02" title="四个应对没有绝对对错，但防守质量差很多">
              按 0-3 分计。挂断、回拨官方号码、明确拒绝资产操作是高分动作；
              「我再看看」「真的吗」这类停在原地的话不是。
            </Row>
            <Row index="03" title={`题库 ${SJT_QUESTIONS.length} 题，每次随机 10 题`}>
              抽题覆盖 10 类风险信号，选项顺序也会打乱——记住位置没有用，只能靠当场判断。
            </Row>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <button
              onClick={start}
              className="group inline-flex h-12 items-center justify-center gap-2.5 rounded-control bg-primary px-7 text-[15px] font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark active:translate-y-px"
            >
              开始测验
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </button>
            <Link
              href="/"
              className="text-[13px] text-muted-foreground transition hover:text-accent"
            >
              暂时跳过，先回去
            </Link>
          </div>

          {phase === 'pre' && (
            <p className="mt-6 max-w-[36rem] border-l-2 border-accent/50 pl-4 text-[12.5px] leading-[1.85] text-muted-foreground">
              跳过前测，报告页就没有可以对比的起点——训练后的「提升幅度」会变成一个说不清的数字。
            </p>
          )}
        </div>
      </div>
    );
  }

  // ========= 结果页 =========
  if (stage === 'done' && quiz && grade) {
    const prePercent = preResult ? Math.round((preResult.score / preResult.total) * 100) : null;
    const improvement =
      phase === 'post' && prePercent !== null ? grade.percent - prePercent : null;

    return (
      <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
        <div className="max-w-[46rem]">
          <div className="type-eyebrow">{copy.title} · 结果</div>

          {/* 分数：宋体大字 + 等宽数字。前测分并排放在旁边，差值才是重点。 */}
          <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-4">
            <div className="flex items-end gap-2">
              <span className="tabular font-serif text-[4rem] leading-none tracking-tight text-foreground md:text-[4.75rem]">
                {grade.percent}
              </span>
              <span className="mb-2 text-[12px] text-muted-foreground">分</span>
            </div>

            {prePercent !== null && (
              <div className="mb-1.5">
                <div className="font-mono text-[10px] tracking-[0.12em] text-neutral-500">
                  前测基线
                </div>
                <div className="tabular mt-0.5 font-serif text-[1.5rem] leading-none text-muted-foreground">
                  {prePercent}
                </div>
              </div>
            )}
          </div>

          <p className="mt-4 text-[13px] leading-[1.85] text-muted-foreground">
            答题质量得分{' '}
            <span className="tabular text-foreground/80">
              {grade.score} / {grade.total}
            </span>
            。分数按每个选项的防守质量累计，不是答对题数。
          </p>

          {improvement !== null && (
            <p
              className={`mt-4 border-l-2 pl-4 text-[13.5px] leading-[1.85] ${
                improvement >= 0
                  ? 'border-l-safe text-safe'
                  : 'border-l-warning text-warning'
              }`}
            >
              <span className="tabular font-semibold">
                {improvement >= 0 ? `+${improvement} 分` : `${improvement} 分`}
              </span>
              {improvement >= 0
                ? `　比前测高 ${improvement} 分。这是同题库、同规则下的可比差值。`
                : '　比前测低了。分数会浮动，但值得回看下面哪几题掉下去了。'}
            </p>
          )}

          {phase === 'post' && prePercent === null && (
            <p className="mt-4 border-l-2 border-border pl-4 text-[12.5px] leading-[1.85] text-muted-foreground">
              没有找到前测记录，所以这里只有绝对值，没有提升幅度。
            </p>
          )}

          {/* 逐题解析 */}
          <div className="mt-10 flex items-baseline justify-between gap-3">
            <div className="type-eyebrow">逐题解析</div>
            <div className="font-mono text-[10px] tracking-wide text-neutral-500">
              得分 / 该题满分
            </div>
          </div>

          <ol className="mt-3 border-y border-border">
            {quiz.questions.map((q, i) => {
              const detail = grade.details[i];
              const chosen = detail.chosenIndex >= 0 ? q.shuffledOptions[detail.chosenIndex] : null;
              const best = [...q.shuffledOptions].sort((a, b) => b.score - a.score)[0];
              const full = detail.chosenScore === detail.maxScore;

              return (
                <li key={q.id} className="border-b border-border py-5 last:border-b-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="tabular font-mono text-[10.5px] text-neutral-500">
                      第 {String(i + 1).padStart(2, '0')} 题
                    </span>
                    <span
                      className={`tabular font-mono text-[11px] font-semibold ${
                        full ? 'text-safe' : detail.chosenScore > 0 ? 'text-warning' : 'text-danger'
                      }`}
                    >
                      {detail.gained} / {detail.maxScore}
                    </span>
                  </div>

                  <p className="mt-2 font-serif text-[15px] leading-[1.7] text-foreground">
                    {q.stem}
                  </p>

                  {chosen && (
                    <p
                      className={`mt-3 border-l-2 pl-3 text-[12.5px] leading-[1.8] ${
                        full ? 'border-l-safe text-safe' : 'border-l-warning text-warning'
                      }`}
                    >
                      <span className="font-semibold">你选的　</span>
                      {chosen.text}
                    </p>
                  )}
                  {!chosen && (
                    <p className="mt-3 border-l-2 border-l-border pl-3 text-[12.5px] text-muted-foreground">
                      这一题没有作答。
                    </p>
                  )}

                  {detail.chosenScore < 3 && (
                    <p className="mt-2 border-l-2 border-l-border pl-3 text-[12.5px] leading-[1.8] text-foreground/80">
                      <span className="font-semibold">更稳的应对　</span>
                      {best.text}
                    </p>
                  )}

                  <p className="mt-2.5 text-[12px] leading-[1.8] text-muted-foreground">{q.explain}</p>
                  <p className="mt-1 font-mono text-[10px] leading-relaxed text-neutral-500">
                    依据 · {q.theorySource}
                  </p>
                </li>
              );
            })}
          </ol>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-control bg-primary px-6 text-sm font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark active:translate-y-px"
            >
              <Home className="h-4 w-4" aria-hidden />
              返回首页
            </Link>
            <Link href="/scenarios" className="group inline-flex items-center gap-1.5 text-[13px] text-foreground/70 transition hover:text-accent">
              去做一次演练
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ========= 答题页 =========
  if (!quiz) return null;
  const question = quiz.questions[current];
  const pickedIndex = picked[question.id] ?? -1;
  const isLast = current === quiz.questions.length - 1;
  const total = quiz.questions.length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <div className="max-w-[46rem]">
        {/* 进度：眉标 + 等宽 03 / 10，像档案里的页码 */}
        <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
          <span className="type-eyebrow">{copy.title}</span>
          <span className="tabular font-mono text-[11px] tracking-[0.08em] text-neutral-500">
            {String(current + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
        </div>
        <div className="mt-2 h-[2px] w-full bg-muted">
          <div
            className="h-full bg-accent transition-all"
            style={{ width: `${((current + 1) / total) * 100}%` }}
          />
        </div>

        {/* 题干。宋体 + 松行高，读起来像一份案例材料而不是 UI 文案。 */}
        <p className="mt-8 font-serif text-[1.25rem] leading-[1.6] tracking-tight text-foreground">
          {question.stem}
        </p>
        <div className="type-eyebrow mt-6">你会怎么回</div>

        {/* 选项：分隔线列表。选中只留一道朱砂竖条 + 淡朱砂底。 */}
        <div className="mt-2 border-y border-border">
          {question.shuffledOptions.map((opt, idx) => {
            const active = pickedIndex === idx;
            return (
              <button
                key={idx}
                onClick={() => choose(idx)}
                aria-pressed={active}
                className={`group flex w-full items-start gap-3.5 border-b border-l-2 border-b-border px-1 py-4 text-left transition-colors last:border-b-0 ${
                  active
                    ? 'border-l-accent bg-accent-soft'
                    : 'border-l-transparent hover:border-l-neutral-300 hover:bg-muted/60'
                }`}
              >
                <span
                  className={`mt-px w-4 shrink-0 font-mono text-[11px] leading-[1.85] ${
                    active ? 'text-accent' : 'text-neutral-500'
                  }`}
                >
                  {LETTERS[idx]}
                </span>
                <span className="flex-1 text-[15px] leading-[1.85] text-foreground/85">
                  {opt.text}
                </span>
                {active && (
                  <Check className="mt-1.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex items-center justify-between gap-4">
          <button
            onClick={back}
            disabled={current === 0}
            className="inline-flex h-11 items-center gap-1.5 rounded-control px-3 text-[13px] text-muted-foreground transition hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-muted-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            上一题
          </button>

          <button
            onClick={next}
            disabled={pickedIndex < 0}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-control bg-primary px-6 text-sm font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            {isLast ? '提交测验' : '下一题'}
            {!isLast && <ArrowRight className="h-4 w-4" aria-hidden />}
          </button>
        </div>

        {pickedIndex < 0 && (
          <p className="mt-3 text-right text-[11.5px] text-muted-foreground">
            选一个再往下走——这题没有标准答案，但必须表态。
          </p>
        )}
      </div>
    </div>
  );
}

function Row({
  index,
  title,
  children,
}: {
  index: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-4 border-b border-border py-4 last:border-b-0">
      <span className="tabular shrink-0 font-mono text-[10.5px] leading-[1.85] text-neutral-300">
        {index}
      </span>
      <div className="min-w-0">
        <div className="text-[13.5px] font-medium leading-[1.7] text-foreground">{title}</div>
        <p className="mt-1 text-[12.5px] leading-[1.85] text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}
