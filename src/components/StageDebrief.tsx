import Link from 'next/link';
import { LogOut, ShieldCheck, BookOpen, ArrowRight } from 'lucide-react';
import type { DrillSnapshot, TurnRecord } from '@/lib/types';
import { getScenario } from '@/data/scenarios';
import { getFamilyAnalysis, getRelatedCases } from '@/data/cases';
import { assessDefense, stageFromNodeIndex } from '@/lib/engine/defense';

// 报告页的"话术链—心理机制—退出点"复盘。
// 区分两类信息：真实案卷来自通报；五阶段是防御结构分析。
//
// 这一块回答的是"下次怎么办"，所以版面上它必须比心理曲线更具体：
// 每条话术后面都跟一句可执行的动作，写在朱砂竖线里，不和解释文字混排。

const STAGE_ORDER = ['contact', 'trust', 'pressure', 'request', 'review'];

export function StageDebrief({ snapshot }: { snapshot: DrillSnapshot }) {
  const scenario = getScenario(snapshot.scenarioId);
  const analysis = scenario?.caseFamily ? getFamilyAnalysis(scenario.caseFamily) : undefined;
  const related = scenario?.caseFamily ? getRelatedCases(scenario.caseFamily, 3) : [];

  if (!scenario || !analysis) return null;

  const stageOf = (turn: TurnRecord) =>
    turn.stage ?? stageFromNodeIndex(turn.nodeIndex, scenario.nodes.length);

  const stageTurns = new Map<string, number>();
  for (const turn of snapshot.turns) {
    const stage = stageOf(turn);
    stageTurns.set(stage, (stageTurns.get(stage) ?? 0) + 1);
  }

  const strongExits = snapshot.turns.filter(t => {
    const defense = t.defense ?? assessDefense(t.userText);
    return defense.quality >= 0.85;
  });
  const firstStrongExit = strongExits[0];
  const firstExitStage = firstStrongExit ? stageOf(firstStrongExit) : undefined;

  return (
    <section className="night-card px-5 py-6 md:px-9 md:py-8">
      <div className="type-eyebrow">话术链复盘 · 防御结构分析</div>
      <h2 className="type-h2 mt-2">你在哪个阶段被带着走，又在哪里可以退出</h2>
      <p className="mt-2.5 max-w-2xl text-[13.5px] leading-[1.85] text-muted-foreground">
        {analysis.whyItWorks}
      </p>

      {/* 心理学机制：不做彩色胶囊，用「」括起来的一行标签 */}
      <div className="mt-3.5 flex flex-wrap items-baseline gap-x-3 gap-y-1.5 border-l-2 border-accent/50 pl-3.5">
        <span className="font-mono text-xs tracking-[0.12em] text-[var(--moon-faint)]">机制</span>
        <span className="text-[12.5px] leading-relaxed text-foreground/80">
          {analysis.principles.map((p, i) => (
            <span key={p}>
              {i > 0 && <span className="mx-1.5 text-[var(--moon-faint)]">·</span>}
              「{p}」
            </span>
          ))}
        </span>
      </div>

      {/* 五阶段推进图。等宽五格 + 分隔线，走过的格标出你在这儿说了几轮。 */}
      <div className="mt-7">
        <div className="flex items-baseline justify-between gap-3">
          <div className="type-eyebrow">五阶段</div>
          <div className="font-mono text-xs tracking-wide text-[var(--moon-faint)]">
            {firstExitStage ? '✓ 标出你最早能退出的那一格' : '本次无有效退出点'}
          </div>
        </div>
        <div className="mt-3 grid gap-px overflow-hidden rounded-night border border-border bg-border sm:grid-cols-5">
          {STAGE_ORDER.map((id, index) => {
            const stage = analysis.chain.find(s => s.id === id);
            if (!stage) return null;
            const visited = stageTurns.get(id) ?? 0;
            const isExit = firstExitStage === id;
            return (
              <div
                key={id}
                className={`bg-card px-3 py-3 ${visited > 0 ? 'bg-warning-soft/50' : ''}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold">
                    <span className="tabular font-mono text-xs text-[var(--moon-faint)]">
                      {index + 1}.
                    </span>{' '}
                    {stage.label}
                  </span>
                  {isExit && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-safe" aria-hidden />}
                </div>
                <div className="mt-1 font-mono text-xs text-muted-foreground">
                  {visited > 0 ? `你的回应 ${visited} 轮` : '本次未进入'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 逐步退出动作 */}
      <div className="mt-7">
        <div className="type-eyebrow">每一步的退出动作</div>
        <ol className="mt-3 divide-y divide-border border-y border-border">
          {analysis.chain.map((stage, i) => {
            const turnsHere = snapshot.turns.filter(t => stageOf(t) === stage.id);
            return (
              <li key={stage.id} className="py-4">
                <div className="flex items-baseline gap-2">
                  <span className="tabular font-mono text-xs text-[var(--moon-faint)]">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="text-[13.5px] font-semibold text-foreground">{stage.label}</h3>
                </div>

                <p className="mt-1.5 text-[12.5px] leading-[1.8] text-muted-foreground">
                  {stage.tactic}
                </p>

                <p className="mt-2 flex gap-1.5 border-l-2 border-accent pl-3 text-[12.5px] leading-[1.8] text-foreground/85">
                  <LogOut className="mt-1 h-3 w-3 shrink-0 text-accent" aria-hidden />
                  <span>
                    <span className="font-semibold text-accent">退出动作　</span>
                    {stage.exit}
                  </span>
                </p>

                {turnsHere.length > 0 && (
                  <ul className="mt-2.5 space-y-1.5 pl-3">
                    {turnsHere.map(t => {
                      const d = t.defense ?? assessDefense(t.userText);
                      return (
                        <li
                          key={t.turnIndex}
                          className="text-xs leading-[1.75] text-muted-foreground"
                        >
                          <span className="font-mono text-xs text-[var(--moon-faint)]">
                            {String(t.turnIndex + 1).padStart(2, '0')}
                          </span>{' '}
                          <span className="text-foreground/75">「{t.userText}」</span>{' '}
                          <span className="text-foreground/70">· {d.label}</span>{' '}
                          <span className="tabular">（防守质量 {Math.round(d.quality * 100)}%）</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {firstStrongExit ? (
        <div className="mt-6 rounded-night border border-safe/35 bg-safe-soft px-4 py-4">
          <div className="type-eyebrow text-safe">有效退出</div>
          <p className="mt-1.5 text-[13px] leading-[1.85] text-safe">
            第 <span className="tabular font-semibold">{firstStrongExit.turnIndex + 1}</span> 轮，你做出了「
            {firstStrongExit.defense?.label ?? assessDefense(firstStrongExit.userText).label}」动作。
            {firstStrongExit.turnIndex > 0
              ? '如果更早一轮完成核实或拒绝资产操作，暴露深度还可以进一步降低。'
              : '你在早期就切断了对方的推进空间。'}
          </p>
        </div>
      ) : (
        <div className="mt-6 rounded-night border border-danger/35 bg-danger-soft px-4 py-4">
          <div className="type-eyebrow text-danger">本次没有出现有效退出动作</div>
          <p className="mt-1.5 text-[13px] leading-[1.85] text-danger/90">
            下次至少完成一次独立渠道核实，或明确拒绝转账、验证码、屏幕共享；发现异常时直接终止并拨打 96110。
          </p>
        </div>
      )}

      {related.length > 0 && (
        <div className="mt-7 border-t border-border pt-5">
          <div className="flex items-baseline justify-between gap-3">
            <div className="type-eyebrow inline-flex items-center gap-1.5">
              <BookOpen className="h-3 w-3" aria-hidden />
              同类真实案卷
            </div>
            <Link
              href="/safecall"
              className="group inline-flex items-center gap-1 text-xs text-accent transition hover:underline"
            >
              查看全部案卷
              <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {related.map(c => (
              <li key={c.id}>
                <a
                  href={c.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group block py-2.5 transition-colors hover:bg-muted/60"
                >
                  <div className="text-[13px] leading-[1.7] text-foreground group-hover:text-accent">
                    {c.caseTitle}
                  </div>
                  <div className="mt-0.5 font-mono text-xs tracking-wide text-[var(--moon-faint)]">
                    {c.sourceName} · {c.publishedAt}
                  </div>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
