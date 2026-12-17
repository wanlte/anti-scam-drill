'use client';

import { useMountState } from '@/lib/hooks/useMountState';
import Link from 'next/link';
import { loadQuizResults } from '@/lib/quiz/storage';
import { weakestSignal } from '@/lib/quiz/summary';
import { loadHistory } from '@/lib/storage';
import { SIGNAL_MAP } from '@/data/signals';
import { SCENARIOS } from '@/data/scenarios';
import { dominantSignal } from '@/lib/scenarioSignals';
import { NightCard } from '@/components/ui/night-card';
import { Badge } from '@/components/ui/badge';
import { buttonClass } from '@/components/ui/button';
import type { SignalId } from '@/lib/types';

interface Props {
  /** 服务端算好的「信号 → 推荐场景 id」 */
  recBySignal: Record<string, string>;
}

interface HomeRecState {
  weakId: SignalId | null;
  hasPre: boolean;
  last: { title: string; turns: number } | null;
}

function readHomeState(): HomeRecState {
  let weakId: SignalId | null = null;
  let hasPre = false;
  let last: { title: string; turns: number } | null = null;
  const pre = loadQuizResults().find(r => r.phase === 'pre') ?? null;
  if (pre) {
    hasPre = true;
    weakId = weakestSignal(pre)?.signalId ?? null;
  }
  const history = loadHistory();
  if (history.length > 0) {
    const snap = history[0];
    const sc = SCENARIOS.find(s => s.id === snap.scenarioId);
    last = { title: sc?.title ?? snap.scenarioId, turns: snap.turns.length };
  }
  return { weakId, hasPre, last };
}

export function HomeRecommendation({ recBySignal }: Props) {
  const [{ weakId, hasPre, last }] = useMountState<HomeRecState>(readHomeState, {
    weakId: null,
    hasPre: false,
    last: null,
  });

  const recScenarioId = weakId ? recBySignal[weakId] : undefined;

  return (
    <NightCard eyebrow="推荐" className="mt-10">
      {hasPre && weakId ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="type-h2 text-[var(--moon)]">
              最钝的一格：<span className="text-[var(--gold)]">{SIGNAL_MAP[weakId].label}</span>
            </h2>
            <Badge tone="gold">推荐</Badge>
          </div>
          <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-[var(--moon-dim)]">
            {SIGNAL_MAP[weakId].plainMeaning}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {recScenarioId && (
              <Link
                href={`/train?scenario=${recScenarioId}`}
                className={buttonClass({ variant: 'primary', size: 'md' })}
              >
                打这一剂
              </Link>
            )}
            <Link
              href="/scorecard?view=delta"
              className={buttonClass({ variant: 'outline', size: 'md' })}
            >
              看测试卷分组成绩
            </Link>
          </div>
        </>
      ) : (
        <>
          <h2 className="type-h2 text-[var(--moon)]">量过底，才谈得上推荐</h2>
          <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-[var(--moon-dim)]">
            还没做过测试卷。十格信号里哪一格最钝，现在还不知道——先花三分钟量一下，或者直接从下面挑一剂练。
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link href="/quiz" className={buttonClass({ variant: 'outline', size: 'md' })}>
              先测底
            </Link>
            <Link href="#wall" className={buttonClass({ variant: 'text', size: 'md' })}>
              直接挑一剂练
            </Link>
          </div>
        </>
      )}
      {last && (
        <p className="mt-4 text-xs text-[var(--moon-faint)]">
          上次：{last.title} · 扛到第 {last.turns} 轮
        </p>
      )}
    </NightCard>
  );
}
