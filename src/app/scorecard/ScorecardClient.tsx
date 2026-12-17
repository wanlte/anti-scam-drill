'use client';

import { useMemo, useState } from 'react';
import { useMountState } from '@/lib/hooks/useMountState';
import Link from 'next/link';
import { useDrillStore } from '@/store/drillStore';
import { loadHistory } from '@/lib/storage';
import { loadQuizResults } from '@/lib/quiz/storage';
import { latestByPhase, percentOf, retentionCountdown, weakestSignal } from '@/lib/quiz/summary';
import { buildReport } from '@/lib/score/metrics';
import { SIGNALS, SIGNAL_MAP } from '@/data/signals';
import { getScenario } from '@/data/scenarios';
import { EVIDENCE_CASES } from '@/data/cases';
import { SJT_QUESTIONS } from '@/data/sjtQuestions';
import { loadDifficultyHistory } from '@/lib/gamification/dynamicDifficulty';
import { getReverseCaseBrief } from '@/lib/engine/reverse';
import { loadReverseHistory, type ReverseHistoryRecord } from '@/lib/reverseStorage';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { NightCard } from '@/components/ui/night-card';
import { Button, buttonClass } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Stat } from '@/components/ui/stat';
import { Empty } from '@/components/ui/empty';
import { Notice } from '@/components/ui/notice';
import { Disclosure } from '@/components/ui/disclosure';
import { RadioCards } from '@/components/ui/radio-cards';
import { Overlay } from '@/components/ui/overlay';
import { ThreePointCurve, type CurvePoint } from '@/components/ui/three-point-curve';
import { RankBadge } from '@/components/RankBadge';
import { ReportCard } from '@/components/ReportCard';
import { ScoreBreakdown } from '@/components/ScoreBreakdown';
import { SignalTimeline } from '@/components/SignalTimeline';
import { StageDebrief } from '@/components/StageDebrief';
import { EvidencePanel } from '@/components/EvidencePanel';
import { PsychologyTimeline, hasPsychologyData } from '@/components/PsychologyTimeline';
import { ImageExporter } from '@/components/ImageExporter';
import { QuizRunner } from '@/components/quiz/quiz-runner';
import { PracticeDrill } from '@/components/practice/practice-drill';
import type { DrillMetrics, DrillSnapshot, QuizPhase, SignalId, SjtResult } from '@/lib/types';

type View = 'replay' | 'delta' | 'curve';

const PHASE_LABEL: Record<QuizPhase, string> = {
  pre: '测试卷（前测）',
  post: '后测',
  retention: '7 日留存',
  practice: '再练卷',
};

const VIEW_ITEMS = [
  { value: 'replay', label: '慢镜头' },
  { value: 'delta', label: '成绩单' },
  { value: 'curve', label: '曲线' },
];

function breakInfo(m: DrillMetrics | null) {
  const list = m?.appraisals ?? [];
  const complied = list.filter(a => a.verdict === 'complied').length;
  return {
    total: list.length,
    complied,
    ratio: list.length ? Math.round((complied / list.length) * 100) : 0,
  };
}

export function ScorecardClient({
  initialView,
  initialScenario,
}: {
  initialView: View;
  initialScenario?: string;
}) {
  const store = useDrillStore();
  const [view, setView] = useState<View>(initialView);
  const [detailOpen, setDetailOpen] = useState(false);
  const [results, setResults] = useMountState<SjtResult[]>(loadQuizResults, []);
  const [history] = useMountState<DrillSnapshot[]>(loadHistory, []);
  const [reverseHistory] = useMountState<ReverseHistoryRecord[]>(loadReverseHistory, []);

  const refresh = () => setResults(loadQuizResults());
  const { pre, post, retention } = useMemo(() => latestByPhase(results), [results]);

  const snapshots = useMemo(() => {
    const list = [...(store.snapshot ? [store.snapshot] : []), ...history];
    const seen = new Set<number>();
    return list.filter(s => {
      if (seen.has(s.settledAt)) return false;
      seen.add(s.settledAt);
      return true;
    });
  }, [store.snapshot, history]);

  return (
    <div className="flex flex-col gap-6">
      <header className="reveal">
        <p className="type-eyebrow">复盘</p>
        <h1 className="type-display mt-2 text-[var(--moon)]">这一局，留下了什么？</h1>
        <p className="type-lead mt-4 max-w-[54ch] text-[var(--moon-dim)]">
          不看分数，看两件事：你当靶子时漏了哪一格；你当骗子时，在哪一步让人松了口。
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-2">
        <TargetLessonCard
          snapshots={snapshots}
          onOpenDetail={() => {
            setDetailOpen(true);
            setView('replay');
          }}
        />
        <ScammerLessonCard
          records={reverseHistory}
          onOpenDetail={() => {
            setDetailOpen(true);
            setView('replay');
          }}
        />
      </div>

      <Disclosure
        key={detailOpen ? 'detail-open' : 'detail-closed'}
        defaultOpen={detailOpen ? ['detail'] : []}
        items={[
          {
            id: 'detail',
            title: (
              <span className="flex flex-wrap items-baseline gap-2">
                <span className="font-serif text-base text-[var(--moon)]">展开详细复盘</span>
                <span className="type-meta text-[var(--moon-dim)]">
                  慢镜头 · 测试卷对照 · 曲线与加练
                </span>
              </span>
            ),
            content: (
              <div className="flex flex-col gap-5 pt-2">
                <SegmentedControl
                  items={VIEW_ITEMS}
                  value={view}
                  onChange={v => setView(v as View)}
                  label="复盘视图"
                />

                {view === 'replay' && (
                  <ReplayTab
                    snapshots={snapshots}
                    liveMetrics={store.metrics}
                    onGoDelta={() => setView('delta')}
                    initialScenario={initialScenario}
                  />
                )}
                {view === 'delta' && (
                  <DeltaTab
                    pre={pre}
                    post={post}
                    retention={retention}
                    snapshots={snapshots}
                    onRefresh={refresh}
                    onGoCurve={() => setView('curve')}
                  />
                )}
                {view === 'curve' && (
                  <CurveTab
                    pre={pre}
                    post={post}
                    retention={retention}
                    results={results}
                    snapshots={snapshots}
                    onRefresh={refresh}
                    onGoDelta={() => setView('delta')}
                  />
                )}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}

// ===================== 经验卡（首页主体） =====================

const VERDICT_LABEL: Record<string, string> = {
  recognized: '识破',
  partial: '半信半疑',
  neutral: '没接住',
  complied: '上钩',
};

function TargetLessonCard({
  snapshots,
  onOpenDetail,
}: {
  snapshots: DrillSnapshot[];
  onOpenDetail: () => void;
}) {
  const latest = snapshots[0] ?? null;
  if (!latest) {
    return (
      <NightCard pad={24}>
        <Badge tone="neutral">我当靶子</Badge>
        <h2 className="type-h2 mt-3 text-[var(--moon)]">还没上过场</h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--moon-dim)]">
          先去演练场完整走一局。被话术压过一次，才知道自己会在哪一秒松口。
        </p>
        <div className="mt-5">
          <Link href="/train" className={buttonClass({ variant: 'outline', size: 'sm' })}>
            去演一局
          </Link>
        </div>
      </NightCard>
    );
  }

  const scenario = getScenario(latest.scenarioId);
  const metrics = buildReport(latest);
  const appraisals = metrics.appraisals?.length
    ? metrics.appraisals
    : metrics.timeline.map(t => t.appraisal).filter((a): a is NonNullable<typeof a> => Boolean(a));
  const complied = appraisals.filter(a => a.verdict === 'complied');
  const recognized = appraisals.filter(a => a.verdict === 'recognized');
  const missedSignals = complied.flatMap((a, index) => {
    const line = metrics.timeline.find(t => t.turnIndex === a.turnIndex) ?? metrics.timeline[index];
    return line?.signals ?? [];
  });
  const signalCounts = new Map<SignalId, number>();
  for (const id of missedSignals) signalCounts.set(id, (signalCounts.get(id) ?? 0) + 1);
  const weakestId = Array.from(signalCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] as SignalId | undefined;
  const signal = weakestId ? SIGNAL_MAP[weakestId] : null;
  const date = new Date(latest.settledAt).toLocaleDateString('zh-CN');

  return (
    <NightCard pad={24} className="flex min-w-0 flex-col">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="warning">我当靶子</Badge>
        {scenario && <span className="type-meta text-[var(--moon-dim)]">{scenario.title}</span>}
        <span className="type-meta text-[var(--moon-faint)]">{date}</span>
      </div>
      <h2 className="type-h2 mt-3 text-[var(--moon)]">
        {signal ? `最容易漏的一格：${signal.label}` : '这一局，台词接得稳'}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[var(--moon-dim)]">
        {signal ? signal.plainMeaning : '没有把哪一格交给对方，下一次保持先核实再回应。'}
      </p>
      <ul className="mt-4 flex flex-col gap-2.5 border-t border-[var(--night-line)] pt-4 text-sm leading-relaxed">
        <li className="flex gap-2.5">
          <span className="type-eyebrow mt-1 shrink-0">识别</span>
          <span className="text-[var(--moon)]">
            {signal
              ? `对方用「${signal.label}」时，先问一句：这件事真的只能现在做吗？`
              : '话术越完整，越要停一下；完整的理由往往是提前准备好的。'}
          </span>
        </li>
        <li className="flex gap-2.5">
          <span className="type-eyebrow mt-1 shrink-0">避免</span>
          <span className="text-[var(--moon)]">
            {signal?.correctAction ?? '先挂断、先核实身份，再谈钱、验证码和屏幕共享。'}
          </span>
        </li>
        {scenario?.customAdvice?.warning && (
          <li className="flex gap-2.5">
            <span className="type-eyebrow mt-1 shrink-0">记住</span>
            <span className="text-[var(--moon)]">{scenario.customAdvice.warning}</span>
          </li>
        )}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--night-line)] pt-4">
        <span className="type-meta text-[var(--moon-dim)]">
          这一局：识破 <span className="tabular text-[var(--moon)]">{recognized.length}</span> 轮 · 上钩{' '}
          <span className="tabular text-[var(--moon)]">{complied.length}</span> 轮
          {appraisals.length > 0 && (
            <>
              {' · '}
              <span className="text-[var(--moon-faint)]">
                {appraisals.map(a => VERDICT_LABEL[a.verdict] ?? a.verdict).join(' / ')}
              </span>
            </>
          )}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Link
          href={`/train?scenario=${latest.scenarioId}`}
          className={buttonClass({ variant: 'outline', size: 'sm' })}
        >
          再练这一场
        </Link>
        <Button variant="text" size="sm" onClick={onOpenDetail}>
          看这一局的慢镜头
        </Button>
        {weakestId && (
          <Link
            href="/cases"
            className={buttonClass({ variant: 'text', size: 'sm' })}
          >
            看这一类真实案例
          </Link>
        )}
      </div>
    </NightCard>
  );
}

function ScammerLessonCard({
  records,
  onOpenDetail,
}: {
  records: ReverseHistoryRecord[];
  onOpenDetail: () => void;
}) {
  const latest = records[0] ?? null;
  if (!latest) {
    return (
      <NightCard pad={24}>
        <Badge tone="danger">我当骗子</Badge>
        <h2 className="type-h2 mt-3 text-[var(--moon)]">还没试过行骗</h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--moon-dim)]">
          去反向演练场当一次骗子。亲手说出一套话术，再回头防守，会更容易认出那一步。
        </p>
        <div className="mt-5">
          <Link href="/reverse" className={buttonClass({ variant: 'outline', size: 'sm' })}>
            去反向演练
          </Link>
        </div>
      </NightCard>
    );
  }

  const brief = getReverseCaseBrief(latest.session);
  const analysis = brief?.analysis ?? null;
  const trusted = latest.session.trustedStages ?? [];
  const lastStageId = trusted[trusted.length - 1];
  const stage = analysis?.chain.find(s => s.id === lastStageId) ?? analysis?.chain[0] ?? null;
  const primarySignalId = stage?.signals[0] ?? analysis?.signalIds[0];
  const signal = primarySignalId ? SIGNAL_MAP[primarySignalId] : null;
  const won = latest.session.outcome === 'won';
  const date = new Date(latest.settledAt).toLocaleDateString('zh-CN');
  const title = won
    ? '你骗到过一次：记住那种“再补一句就信了”的感觉'
    : '你被识破了：那句话，就是普通人的刹车点';

  return (
    <NightCard pad={24} className="flex min-w-0 flex-col">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="danger">我当骗子</Badge>
        {analysis && <span className="type-meta text-[var(--moon-dim)]">{analysis.familyLabel}</span>}
        <span className="type-meta text-[var(--moon-faint)]">{date}</span>
      </div>
      <h2 className="type-h2 mt-3 text-[var(--moon)]">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-[var(--moon-dim)]">
        {won
          ? '被你得手，不代表对方笨；是那一步把犹豫压了下去。下次防守，就从这一步拦。'
          : '对方最后没有松口。回看是哪一句让他开始核实——那就是值得复制的动作。'}
      </p>
      <ul className="mt-4 flex flex-col gap-2.5 border-t border-[var(--night-line)] pt-4 text-sm leading-relaxed">
        <li className="flex gap-2.5">
          <span className="type-eyebrow mt-1 shrink-0">这一步有效</span>
          <span className="text-[var(--moon)]">
            {stage?.tactic ?? analysis?.whyItWorks ?? '先给一个合理理由，再提出很小的要求。'}
          </span>
        </li>
        <li className="flex gap-2.5">
          <span className="type-eyebrow mt-1 shrink-0">如何识别</span>
          <span className="text-[var(--moon)]">
            {signal
              ? `看到「${signal.label}」：${signal.plainMeaning}`
              : '听到验证码、转账、共享屏幕这类要求，先停十秒。'}
          </span>
        </li>
        <li className="flex gap-2.5">
          <span className="type-eyebrow mt-1 shrink-0">如何避免</span>
          <span className="text-[var(--moon)]">
            {stage?.exit ?? analysis?.exitPoints[0] ?? '先挂断，自己拨官方电话核实。'}
          </span>
        </li>
        {analysis?.whyItWorks && (
          <li className="flex gap-2.5">
            <span className="type-eyebrow mt-1 shrink-0">相似经验</span>
            <span className="text-[var(--moon)]">{analysis.whyItWorks}</span>
          </li>
        )}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--night-line)] pt-4">
        <span className="type-meta text-[var(--moon-dim)]">
          {won ? '结果：对方上钩' : '结果：被识破'}
          {trusted.length > 0 && (
            <>
              {' · '}已推进 <span className="tabular text-[var(--moon)]">{trusted.length}</span> 段
            </>
          )}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Link href="/reverse" className={buttonClass({ variant: 'outline', size: 'sm' })}>
          再当一次骗子
        </Link>
        <Link href="/cases" className={buttonClass({ variant: 'text', size: 'sm' })}>
          看同类真实案例
        </Link>
        <Button variant="text" size="sm" onClick={onOpenDetail}>
          翻看详细复盘
        </Button>
      </div>
    </NightCard>
  );
}

// ===================== 慢镜头 =====================

function ReplayTab({
  snapshots,
  liveMetrics,
  onGoDelta,
  initialScenario,
}: {
  snapshots: DrillSnapshot[];
  liveMetrics: DrillMetrics | null;
  onGoDelta: () => void;
  initialScenario?: string;
}) {
  // initialScenario 命中的那一局作为默认回放对象；用户手动选择后以用户选择为准。
  const scenarioPick = initialScenario
    ? snapshots.findIndex(s => s.scenarioId === initialScenario)
    : -1;
  const [pickedPick, setPickedPick] = useState<number | null>(null);
  const pick = pickedPick ?? (scenarioPick >= 0 ? scenarioPick : 0);
  const [caseOpen, setCaseOpen] = useState(false);

  const snapshot = snapshots[pick] ?? snapshots[0] ?? null;

  if (!snapshot) {
    return (
      <Empty
        title="还没有可回放的卷宗"
        description="完整走完一局演练后，这里会留一份慢镜头。现在先去练一局，或者先量个底。"
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/train" className={buttonClass({ variant: 'outline', size: 'md' })}>
              去练一局
            </Link>
            <Link href="/quiz" className={buttonClass({ variant: 'text', size: 'md' })}>
              先测底
            </Link>
          </div>
        }
      />
    );
  }

  const scenario = getScenario(snapshot.scenarioId);
  const metrics = pick === 0 && liveMetrics ? liveMetrics : buildReport(snapshot);
  const previous = snapshots
    .filter(s => s.scenarioId === snapshot.scenarioId && s.settledAt < snapshot.settledAt)
    .sort((a, b) => b.settledAt - a.settledAt)[0];
  const prevScore = previous ? buildReport(previous).score : null;
  const scoreDelta = prevScore !== null ? metrics.score - prevScore : null;
  const brk = breakInfo(metrics);
  const prevBrk = previous ? breakInfo(buildReport(previous)) : null;
  // 被破信号 → 真实案例抽屉（按被破 SignalId 匹配，而不是只看场景）
  const brokenSignals = Array.from(
    new Set(
      metrics.timeline
        .filter(t => t.appraisal?.verdict === 'complied')
        .flatMap(t => t.signals),
    ),
  );
  const matchedCases = brokenSignals.length
    ? EVIDENCE_CASES.filter(c => c.analysis.signalIds.some(id => brokenSignals.includes(id))).slice(0, 3)
    : [];

  const items = snapshots.slice(0, 6).map((s, i) => {
    const sc = getScenario(s.scenarioId);
    return { value: String(i), label: sc?.title ?? s.scenarioId };
  });

  return (
    <div className="flex flex-col gap-6">
      {snapshots.length >= 3 && (
        <Notice tone="info" title="更早的周期已降级为仅存读数">
          本地只保留最近 3 局完整慢镜头；被 history 挤掉的周期仅剩成绩单读数，不再可回放。
        </Notice>
      )}
      {snapshots.length > 1 && (
        <SegmentedControl
          items={items}
          value={String(pick)}
          onChange={v => setPickedPick(Number(v))}
          label="选择要回放的一局"
          variant="chip"
        />
      )}
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs text-[var(--moon-faint)]">
        {scenario && <span className="text-[var(--moon-dim)]">{scenario.title}</span>}
        <span>{snapshot.turns.length} 轮对话</span>
        <span>{new Date(snapshot.settledAt).toLocaleDateString('zh-CN')}</span>
      </div>

      <ReportCard metrics={metrics} />
      <div className="flex flex-wrap gap-x-8 gap-y-2 border-y border-[var(--night-line)] px-1 py-3">
        <Stat
          label="本局破防轮数"
          value={brk.complied}
          hint={prevBrk ? `上一局 ${prevBrk.complied} 轮` : '首次演练'}
        />
        <Stat
          label="上钩轮占比"
          value={brk.ratio}
          unit="%"
          hint={prevBrk ? `上一局 ${prevBrk.ratio}%` : '首局不做比较'}
        />
      </div>
      {scoreDelta !== null ? (
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-y border-[var(--night-line)] px-1 py-3">
          <span className="text-[12.5px] text-[var(--moon-dim)]">
            同场景上一局 <span className="tabular text-[var(--moon)]">{prevScore}</span> 分
          </span>
          <span className={`tabular text-[13px] font-semibold ${scoreDelta >= 0 ? 'text-[var(--safe)]' : 'text-[var(--warning)]'}`}>
            {scoreDelta >= 0 ? `进步 ${scoreDelta} 分 ↑` : `退步 ${Math.abs(scoreDelta)} 分 ↓`}
          </span>
        </div>
      ) : (
        <p className="border-y border-[var(--night-line)] px-1 py-3 text-[12.5px] text-[var(--moon-dim)]">
          {scenario ? `这是你在「${scenario.title}」的首次演练——再练一次同一场景，这里会显示分数变化。` : '首次演练。'}
        </p>
      )}

      <ScoreBreakdown metrics={metrics} />
      {hasPsychologyData(snapshot) && snapshot.psychology && (
        <PsychologyTimeline data={snapshot.psychology} />
      )}
      <SignalTimeline snapshot={snapshot} metrics={metrics} />
      <StageDebrief snapshot={snapshot} />
      {scenario && <EvidencePanel scenario={scenario} />}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--night-line)] pt-5">
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/train?scenario=${snapshot.scenarioId}`}
            className={buttonClass({ variant: 'outline', size: 'sm' })}
          >
            重练本场景
          </Link>
          <Button variant="text" size="sm" onClick={onGoDelta}>
            看成绩单与 Δ
          </Button>
          {matchedCases.length > 0 && (
            <Button variant="text" size="sm" onClick={() => setCaseOpen(true)}>
              被破信号的真实案例（{matchedCases.length}）
            </Button>
          )}
        </div>
        <ImageExporter snapshot={snapshot} metrics={metrics} />
      </div>

      <Overlay
        open={caseOpen}
        onClose={() => setCaseOpen(false)}
        side="right"
        title="被破那一格 · 真实案例"
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-[var(--moon-dim)]">
            按这一局被破的 SignalId 匹配公开通报案例；案例描述来自通报原文，分析层为结构标注。
          </p>
          {matchedCases.map(c => (
            <article key={c.id} className="border-b border-[var(--night-line)] pb-4 last:border-b-0">
              <h3 className="font-serif text-base text-[var(--moon)]">{c.caseTitle}</h3>
              <p className="mt-1 font-mono text-[11px] text-[var(--moon-faint)]">
                {c.sourceName} · {c.publishedAt} · {c.analysis.familyLabel}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--moon-dim)]">{c.officialTip}</p>
              <a
                href={c.url}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-2 inline-block text-sm text-[var(--moon)] underline underline-offset-4"
              >
                查看原文
              </a>
            </article>
          ))}
        </div>
      </Overlay>
    </div>
  );
}

// ===================== 成绩单（Δ） =====================

function DeltaTab({
  pre,
  post,
  retention,
  snapshots,
  onRefresh,
  onGoCurve,
}: {
  pre: SjtResult | null;
  post: SjtResult | null;
  retention: SjtResult | null;
  snapshots: DrillSnapshot[];
  onRefresh: () => void;
  onGoCurve: () => void;
}) {
  const prePct = percentOf(pre);
  const postPct = percentOf(post);
  const retPct = percentOf(retention);
  const delta = prePct !== null && postPct !== null ? postPct - prePct : null;
  const inNoiseBand = delta !== null && Math.abs(delta) <= 5;
  const ceiling = prePct !== null && prePct >= 85;
  const weakest = weakestSignal(post) ?? weakestSignal(pre);
  const latest = snapshots[0] ?? null;
  const latestMetrics = latest ? buildReport(latest) : null;
  const previousSnapshot = snapshots[1] ?? null;
  const brk = breakInfo(latestMetrics);
  const prevBrk = previousSnapshot ? breakInfo(buildReport(previousSnapshot)) : null;

  const contrastRows = useMemo(() => {
    if (!pre?.signalScores || !post?.signalScores) return [];
    const ids = SIGNALS.map(s => s.id);
    return ids
      .filter(id => pre.signalScores?.[id] && post.signalScores?.[id])
      .map(id => {
        const a = pre.signalScores![id]!;
        const b = post.signalScores![id]!;
        return {
          id,
          label: SIGNAL_MAP[id].label,
          preRate: a.max ? a.gained / a.max : 0,
          postRate: b.max ? b.gained / b.max : 0,
        };
      });
  }, [pre, post]);

  if (!pre) {
    return (
      <div className="flex flex-col gap-5">
        <Empty
          title="先有起点，才谈得上变化"
          description="还没有前测成绩。先花三分钟量个底；没有它，后面的「变强了多少」说不清。"
          action={
            <Link href="/quiz" className={buttonClass({ variant: 'primary', size: 'md' })}>
              去做测试卷
            </Link>
          }
        />
        {latestMetrics && (
          <NightCard eyebrow="演练侧读数" title="没有前测时，先看这一局">
            <p className="text-sm text-[var(--moon-dim)]">
              这只是一局的读数，不能当「变化」用；它列在这里，是让你先知道自己的一个截面。
            </p>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <Stat label="识破率" value={Math.round(latestMetrics.metrics.recognitionRate * 100)} unit="%" />
              <Stat label="暴露深度" value={Math.round(latestMetrics.metrics.exposureDepth * 100)} unit="%" />
              <Stat label="挽回率" value={Math.round(latestMetrics.metrics.recoveryRate * 100)} unit="%" tone="safe" />
            </div>
            <div className="mt-4 border-t border-[var(--night-line)] pt-4">
              <div className="grid grid-cols-2 gap-4">
                <Stat
                  label="破防轮数（本局 / 上一局）"
                  value={`${brk.complied} / ${prevBrk ? prevBrk.complied : '—'}`}
                  hint={previousSnapshot ? '上一局为同场景最近一局' : '暂无上一局'}
                />
                <Stat label="判词分布" value={latestMetrics.verdictSummary ?? '—'} />
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[var(--moon-faint)]">
                没有前测时，演练侧读数看的是：破防轮数 vs 上一局、TurnVerdict 四档分布、以及 vigilance 击穿点。
              </p>
            </div>
          </NightCard>
        )}
      </div>
    );
  }

  if (!post) {
    return (
      <div className="flex flex-col gap-5">
        <NightCard eyebrow="后测" title="还差最后一锤：把这一套题再答一遍">
          <p className="text-sm leading-relaxed text-[var(--moon-dim)]">
            前测已量到 <span className="tabular text-[var(--moon)]">{prePct}%</span>。同一套情境题再答一遍，才有前后可比的两个分数——而且同一卷只量一次，别跳过。
          </p>
        </NightCard>
        <QuizRunner phase="post" label="后测" bank={SJT_QUESTIONS} onComplete={onRefresh} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <NightCard eyebrow="成绩单" title="同一把尺，量了两次">
        <div className="mt-2 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Stat label="前测" value={prePct ?? 0} unit="%" />
          <Stat label="后测" value={postPct ?? 0} unit="%" tone="gold" />
          <Stat
            label="Δ 变化"
            value={delta !== null && delta > 0 ? `+${delta}` : delta ?? 0}
            unit="分"
            tone={delta !== null && delta > 0 ? 'safe' : 'default'}
          />
        </div>
        <div className="mt-4">
          {ceiling ? (
            <Notice tone="warning" title="天花板条款生效：Δ 判词让位演练侧判词">
              前测已到 {prePct}%——再往上可测空间不足，Δ 的涨跌不再当作「变强/退步」的判词。改看演练侧：
              破防轮数前后差、TurnVerdict 上钩占比迁移、7 日留存相对后测的衰减。
            </Notice>
          ) : inNoiseBand ? (
            <Notice tone="warning" title="仍在 ±5 分噪声带内">
              {Math.abs(delta ?? 0)} 分的差距可能来自题目抽样与状态波动，先别急着把它当「变强」或「退步」。
            </Notice>
          ) : (
            <Notice tone={delta !== null && delta > 0 ? 'safe' : 'warning'} title={delta !== null && delta > 0 ? '超出噪声带：这次确实往上走了一截' : '低于噪声带：回去再练那一格'}>
              报告给出的是区间读数，不是判卷。真正算数的是在下一次压力里，你做的动作有没有变。
            </Notice>
          )}
        </div>
      </NightCard>

      {ceiling && (
        <NightCard eyebrow="演练侧判词" title="测验贴近天花板，只看压力下的动作">
          <div className="mt-2 grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Stat
              label="破防轮数前后差"
              value={prevBrk ? `${brk.complied - prevBrk.complied > 0 ? '+' : ''}${brk.complied - prevBrk.complied}` : `${brk.complied}`}
              hint={prevBrk ? `本局 ${brk.complied} / 上一局 ${prevBrk.complied}` : '首次演练'}
            />
            <Stat
              label="上钩占比迁移"
              value={brk.ratio}
              unit="%"
              tone="warning"
              hint={prevBrk ? `上一局 ${prevBrk.ratio}%` : '暂无上一局'}
            />
            <Stat
              label="留存−后测衰减"
              value={retPct !== null && postPct !== null ? `${retPct - postPct}` : '未测'}
              unit={retPct !== null && postPct !== null ? '分' : undefined}
              hint={retPct === null ? '7 日留存尚未作答' : `后测 ${postPct}% → 留存 ${retPct}%`}
            />
          </div>
        </NightCard>
      )}

      {weakest && (
        <NightCard eyebrow="下一步" title={`最该补的一格：${SIGNAL_MAP[weakest.signalId].label}`}>
          <p className="text-sm leading-relaxed text-[var(--moon-dim)]">
            {SIGNAL_MAP[weakest.signalId].plainMeaning}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/train" className={buttonClass({ variant: 'outline', size: 'sm' })}>
              去演练场开练
            </Link>
            <Button variant="text" size="sm" onClick={onGoCurve}>
              看曲线与加练
            </Button>
          </div>
        </NightCard>
      )}

      {contrastRows.length > 0 && (
        <NightCard eyebrow="逐信号对照" title="哪一格动了，哪一格没动">
          <div className="flex flex-col gap-2">
            {contrastRows.map(row => {
              const diff = Math.round((row.postRate - row.preRate) * 100);
              return (
                <div key={row.id} className="flex items-center justify-between gap-3 border-b border-[var(--night-line)] py-2 text-sm last:border-b-0">
                  <span className="text-[var(--moon)]">{row.label}</span>
                  <span className="tabular font-mono text-xs text-[var(--moon-dim)]">
                    {Math.round(row.preRate * 100)}% → {Math.round(row.postRate * 100)}%
                    <span className={diff > 0 ? 'ml-2 text-[var(--safe)]' : diff < 0 ? 'ml-2 text-[var(--warning)]' : 'ml-2 text-[var(--moon-faint)]'}>
                      {diff > 0 ? `+${diff}` : diff}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </NightCard>
      )}

      {latestMetrics && (
        <NightCard eyebrow="交叉验证" title="演练侧读数（不是测验分数）">
          <p className="text-sm text-[var(--moon-dim)]">
            自报（前/后测）看的是「你知道多少」，演练看的是「压力下你做出来多少」。两路不一致很常见。
          </p>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <Stat label="识破率" value={Math.round(latestMetrics.metrics.recognitionRate * 100)} unit="%" />
            <Stat label="暴露深度" value={Math.round(latestMetrics.metrics.exposureDepth * 100)} unit="%" />
            <Stat label="挽回率" value={Math.round(latestMetrics.metrics.recoveryRate * 100)} unit="%" tone="safe" />
          </div>
        </NightCard>
      )}

      <ContractStrip post={post} onGoCurve={onGoCurve} />

      <NightCard eyebrow="加剂入口" pad={16}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[var(--moon-dim)]">
            想换一靶、或按最钝信号再加一剂？加剂只从这里发起。多靶归因如实标注：不同场景的读数不能直接相加。
          </p>
          <Link href="/" className={buttonClass({ variant: 'outline', size: 'sm' })}>
            换/加靶再练
          </Link>
        </div>
      </NightCard>
    </div>
  );
}

function ContractStrip({ post, onGoCurve }: { post: SjtResult; onGoCurve: () => void }) {
  const countdown = retentionCountdown(post);
  if (!countdown) return null;
  return (
    <NightCard eyebrow="7 日契约" pad={16}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--moon-dim)]">
          {countdown.due
            ? '7 天到了——做一次留存测验，看看这剂有没有留在身上。'
            : `契约已启动：距 7 日留存还有 ${countdown.daysLeft} 天。起点按你做完后测的时间算，不另立一把尺。`}
        </p>
        <Button variant={countdown.due ? 'primary' : 'outline'} size="sm" onClick={onGoCurve}>
          {countdown.due ? '去测留存' : '看曲线'}
        </Button>
      </div>
    </NightCard>
  );
}

// ===================== 曲线 =====================

function CurveTab({
  pre,
  post,
  retention,
  results,
  snapshots,
  onRefresh,
  onGoDelta,
}: {
  pre: SjtResult | null;
  post: SjtResult | null;
  retention: SjtResult | null;
  results: SjtResult[];
  snapshots: DrillSnapshot[];
  onRefresh: () => void;
  onGoDelta: () => void;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [level, setLevel] = useState<'3' | '2' | '1'>('3');
  const [runId, setRunId] = useState(0);
  const [pickedSignalId, setPickedSignalId] = useState<SignalId | null>(null);
  const [upgradeCounts] = useMountState(
    () => {
      const h = loadDifficultyHistory();
      return {
        drill: h.results.filter(r => r.source !== 'practice').length,
        practice: h.results.filter(r => r.source === 'practice').length,
      };
    },
    { drill: 0, practice: 0 },
  );
  const weak = weakestSignal(post) ?? weakestSignal(pre);
  const signalId = pickedSignalId ?? weak?.signalId ?? 'urgency';

  const points: CurvePoint[] = [];
  const missing: QuizPhase[] = [];
  for (const [phase, r] of [
    ['pre', pre],
    ['post', post],
    ['retention', retention],
  ] as const) {
    const pct = percentOf(r);
    if (pct === null || !r) {
      missing.push(phase);
    } else {
      points.push({ phase, percent: pct, at: new Date(r.at).toLocaleDateString('zh-CN') });
    }
  }

  const prePct = percentOf(pre);
  const postPct = percentOf(post);
  const retPct = percentOf(retention);
  const countdown = retentionCountdown(post);
  const breakCounts = snapshots.map(s => breakInfo(buildReport(s)).complied);
  const bestBreak = breakCounts.length ? Math.min(...breakCounts) : null;

  return (
    <div className="flex flex-col gap-6">
      <NightCard eyebrow="三点一线" title="同一坐标轴，缺格不补 0">
        <ThreePointCurve points={points} missing={missing} />
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--moon-dim)]">
          <span>前测 {prePct !== null ? `${prePct}%` : '未做'}</span>
          <span>后测 {postPct !== null ? `${postPct}%` : '未做'}</span>
          <span>留存 {retPct !== null ? `${retPct}%` : '未做'}</span>
          {prePct !== null && postPct !== null && (
            <span className={postPct - prePct > 5 ? 'text-[var(--safe)]' : 'text-[var(--moon-dim)]'}>
              Δ 前→后 {postPct - prePct > 0 ? `+${postPct - prePct}` : postPct - prePct} 分
            </span>
          )}
          {postPct !== null && retPct !== null && (
            <span className={retPct - postPct < -5 ? 'text-[var(--warning)]' : 'text-[var(--moon-dim)]'}>
              Δ 后→留存 {retPct - postPct > 0 ? `+${retPct - postPct}` : retPct - postPct} 分
            </span>
          )}
        </div>
        {missing.length > 0 && (
          <p className="mt-2 text-xs text-[var(--moon-faint)]">
            还缺：{missing.map(m => PHASE_LABEL[m]).join('、')}。空着就画成空洞，等补上那一点再连线。
          </p>
        )}
      </NightCard>

      {post && !retention && (
        <NightCard eyebrow="7 日留存" title="看看这剂有没有留住">
          {countdown?.due ? (
            <>
              <p className="mb-4 text-sm text-[var(--moon-dim)]">
                距后测已满 7 天。用同一套情境题再答一遍——这是第三点，不是重复前两次。
              </p>
              <QuizRunner phase="retention" label="7 日留存" bank={SJT_QUESTIONS} onComplete={onRefresh} />
            </>
          ) : (
            <p className="text-sm text-[var(--moon-dim)]">
              {countdown
                ? `还差 ${countdown.daysLeft} 天到留存窗口。到点后这里会亮起第三次测验。`
                : '后测完成后开始计 7 日。'}
            </p>
          )}
        </NightCard>
      )}

      {post && retention && (
        <Notice tone="safe" title="留存已完成">
          后测 {postPct}% → 留存 {retPct}%（{retPct !== null && postPct !== null ? retPct - postPct : 0} 分）。若下滑超过 5 分，别自责——把它当作一个提醒：那一格需要再练一次。
        </Notice>
      )}

      {!post && pre && (
        <NightCard eyebrow="下一步" pad={16}>
          <p className="text-sm text-[var(--moon-dim)]">
            曲线要有第二个点才有意义。先回成绩单做完后测。
          </p>
          <div className="mt-3">
            <Button variant="outline" size="sm" onClick={onGoDelta}>
              去做后测
            </Button>
          </div>
        </NightCard>
      )}

      {!pre && (
        <NightCard eyebrow="起点" pad={16}>
          <p className="text-sm text-[var(--moon-dim)]">曲线还没有起点。先花三分钟做一次测试卷。</p>
          <div className="mt-3">
            <Link href="/quiz" className={buttonClass({ variant: 'outline', size: 'sm' })}>
              去做测试卷
            </Link>
          </div>
        </NightCard>
      )}

      <NightCard eyebrow="自比档案" title="只和过去的自己比" pad={16}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Stat
            label="历史最佳破防轮数（最少被破）"
            value={bestBreak !== null ? bestBreak : '—'}
            hint={snapshots.length ? `最近 ${snapshots.length} 局中最好的一局` : '还没有完整演练'}
          />
          <Stat label="累计演练局数" value={snapshots.length} hint="无榜单、无对战" />
          <Stat
            label="升档记录（分列）"
            value={`演练 ${upgradeCounts.drill} · 加练 ${upgradeCounts.practice}`}
            hint="practice 与 drill 升档分开记账"
          />
        </div>
        <div className="mt-4 border-t border-[var(--night-line)] pt-4">
          <RankBadge />
          <p className="mt-2 text-xs text-[var(--moon-faint)]">
            段位只记累计演练与反转经验，不参与分数，也不是主舞台。
          </p>
        </div>
      </NightCard>

      {snapshots.length > 0 && (
        <NightCard eyebrow="历次周期简报" title={`仅保留最近 ${snapshots.length} 局演练（history 3 格降级标注）`}>
          <Disclosure
            items={snapshots.map((s, i) => {
              const sc = getScenario(s.scenarioId);
              const m = buildReport(s);
              return {
                id: `snap-${i}`,
                title: `${sc?.title ?? s.scenarioId} · ${m.score} 分`,
                meta: new Date(s.settledAt).toLocaleString('zh-CN'),
                content: (
                  <p className="text-sm text-[var(--moon-dim)]">
                    共 {s.turns.length} 轮；破防轮数 {breakInfo(m).complied}；{m.verdictSummary}
                  </p>
                ),
              };
            })}
          />
          <p className="mt-2 text-xs leading-relaxed text-[var(--moon-faint)]">
            本地只留最近 3 局完整慢镜头；更早的周期仅存成绩单读数，这里如实标注降级。
          </p>
        </NightCard>
      )}

      {snapshots.length > 0 && (
        <CurveExportButton
          points={points}
          missing={missing}
          prePct={prePct}
          postPct={postPct}
          retPct={retPct}
        />
      )}

      <NightCard eyebrow="加练" pad={16}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[var(--moon-dim)]">
            {weak
              ? `最钝的一格是「${SIGNAL_MAP[weak.signalId].label}」。加练只练那一格，写练习桶，不动成绩单。`
              : '挑一格练两组题。加练写进练习桶，不动成绩单。'}
          </p>
          <Button variant="outline" size="sm" onClick={() => setDrawerOpen(true)}>
            打开加练抽屉
          </Button>
        </div>
      </NightCard>

      {results.length > 0 && (
        <NightCard eyebrow="历史简报" title="前后测的全部记录">
          <Disclosure
            items={results.slice(0, 10).map((r, i) => ({
              id: `q-${i}`,
              title: `${PHASE_LABEL[r.phase]} · ${percentOf(r)}%`,
              meta: new Date(r.at).toLocaleString('zh-CN'),
              content: (
                <p className="text-sm text-[var(--moon-dim)]">
                  得分 {r.score} / {r.total}；共 {r.questionIds.length} 题。
                </p>
              ),
            }))}
          />
        </NightCard>
      )}

      <Overlay
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        side="right"
        title="给这一格加练"
      >
        <div className="flex flex-col gap-5">
          <p className="text-sm text-[var(--moon-dim)]">
            加练不写 quiz 桶，不改前测/后测分数，也不触发 7 日契约；它只记练习桶和难度历史。
          </p>
          <div>
            <p className="mb-2 text-xs text-[var(--moon-faint)]">选一个信号</p>
            <RadioCards
              name="practice-signal"
              label="加练信号"
              columns={2}
              value={signalId}
              onChange={v => {
                setPickedSignalId(v as SignalId);
                setRunId(x => x + 1);
              }}
              options={SIGNALS.map(s => ({ value: s.id, label: s.label }))}
            />
          </div>
          <div>
            <p className="mb-2 text-xs text-[var(--moon-faint)]">难度</p>
            <SegmentedControl
              items={[
                { value: '3', label: '易' },
                { value: '2', label: '中' },
                { value: '1', label: '难' },
              ]}
              value={level}
              onChange={v => {
                setLevel(v as '3' | '2' | '1');
                setRunId(x => x + 1);
              }}
              label="加练难度"
            />
          </div>
          <PracticeDrill
            key={`${signalId}-${level}-${runId}`}
            signalId={signalId}
            level={Number(level) as 1 | 2 | 3}
            onDone={() => setDrawerOpen(false)}
          />
        </div>
      </Overlay>
    </div>
  );
}

// 曲线整卡导出：纯前端 canvas，不引图表库与第三方库。
// 配色沿用玄弈夜底（canvas 不读 CSS 变量，只能重复一份色值）。
function CurveExportButton({
  points,
  missing,
  prePct,
  postPct,
  retPct,
}: {
  points: CurvePoint[];
  missing: QuizPhase[];
  prePct: number | null;
  postPct: number | null;
  retPct: number | null;
}) {
  const download = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // 导出图跟随全站暖白浅色风格（演练场一致），与页面曲线同色系
    const C = {
      canvas: '#F4F2EE', surface: '#FFFFFF', ink: '#16151B', ink2: '#57535F',
      meta: '#6B6773', line: 'rgba(22,21,27,.14)', gold: '#8A6314',
    };
    ctx.fillStyle = C.canvas;
    ctx.fillRect(0, 0, 640, 420);
    ctx.fillStyle = C.surface;
    ctx.fillRect(24, 20, 592, 380);
    ctx.fillStyle = C.ink;
    ctx.font = 'bold 24px "Songti SC", SimSun, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('反诈演练场 · 我的曲线', 320, 48);
    ctx.fillStyle = C.meta;
    ctx.font = '13px system-ui, "PingFang SC", sans-serif';
    ctx.fillText('前测 → 后测 → 7 日留存（缺格留空，不补 0）', 320, 74);
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(70, 100);
    ctx.lineTo(70, 330);
    ctx.lineTo(590, 330);
    ctx.stroke();
    const yOf = (p: number) => 330 - (Math.max(0, Math.min(100, p)) / 100) * 220;
    const xOf: Record<string, number> = { pre: 170, post: 330, retention: 490 };
    const labels: Record<QuizPhase, string> = {
      pre: '前测',
      post: '后测',
      retention: '留存',
      practice: '再练',
    };
    (['pre', 'post', 'retention'] as QuizPhase[]).forEach(phase => {
      ctx.fillStyle = C.meta;
      ctx.font = '12px system-ui, "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(labels[phase], xOf[phase], 354);
    });
    const sorted = [...points].sort((a, b) => xOf[a.phase] - xOf[b.phase]);
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    let started = false;
    for (const p of sorted) {
      const x = xOf[p.phase];
      const y = yOf(p.percent);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
    for (const p of sorted) {
      const x = xOf[p.phase];
      const y = yOf(p.percent);
      ctx.fillStyle = C.gold;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = C.ink;
      ctx.font = '13px system-ui, "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${p.percent}%`, x, y - 12);
    }
    for (const m of missing) {
      ctx.strokeStyle = C.meta;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(xOf[m], 200, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C.meta;
      ctx.font = '12px system-ui, "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('缺', xOf[m], 204);
    }
    ctx.fillStyle = C.ink2;
    ctx.font = '13px system-ui, "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      `前测 ${prePct !== null ? `${prePct}%` : '未做'} · 后测 ${postPct !== null ? `${postPct}%` : '未做'} · 留存 ${retPct !== null ? `${retPct}%` : '未做'}`,
      70,
      392,
    );
    const a = document.createElement('a');
    a.download = '我的曲线.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
  };
  return (
    <Button variant="outline" size="sm" onClick={download} className="self-start">
      导出曲线整卡（PNG）
    </Button>
  );
}
