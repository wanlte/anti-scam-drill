import Link from 'next/link';
import { LogOut, ShieldCheck, Brain } from 'lucide-react';
import type { DrillSnapshot, TurnRecord } from '@/lib/types';
import { getScenario } from '@/data/scenarios';
import { getFamilyAnalysis, getRelatedCases } from '@/data/cases';
import { assessDefense, stageFromNodeIndex } from '@/lib/engine/defense';

// 报告页的"话术链—心理机制—退出点"复盘。
// 区分两类信息：真实案卷来自通报；五阶段是防御结构分析。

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
    <section className="rounded-card border border-border bg-card p-5 space-y-5">
      <div>
        <div className="text-xs text-muted-foreground mb-1">话术链复盘 · 防御结构分析</div>
        <h2 className="text-lg font-semibold tracking-tight">你在哪个阶段被带着走，又在哪里可以退出</h2>
        <p className="mt-2 text-sm leading-6 text-foreground/75">{analysis.whyItWorks}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {analysis.principles.map(p => (
            <span key={p} className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] text-primary">{p}</span>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-5 gap-2">
        {STAGE_ORDER.map((id, index) => {
          const stage = analysis.chain.find(s => s.id === id);
          if (!stage) return null;
          const visited = stageTurns.get(id) ?? 0;
          const isExit = firstExitStage === id;
          return (
            <div
              key={id}
              className={`rounded-control border p-3 ${visited > 0 ? 'border-warning/30 bg-warning-soft/40' : 'border-border bg-muted/40'}`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold">{index + 1}. {stage.label}</span>
                {isExit && <ShieldCheck className="h-3.5 w-3.5 text-safe" />}
              </div>
              <div className="mt-1 text-[10px] text-muted-foreground">
                {visited > 0 ? `你的回应 ${visited} 轮` : '本次未进入'}
              </div>
            </div>
          );
        })}
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">每一步的退出动作</h3>
        {analysis.chain.map((stage, i) => {
          const turnsHere = snapshot.turns.filter(t => stageOf(t) === stage.id);
          return (
            <div key={stage.id} className="rounded-control border border-border p-3">
              <div className="text-xs font-semibold mb-1">{i + 1}. {stage.label}</div>
              <p className="text-sm leading-6 text-foreground/75">{stage.tactic}</p>
              <p className="mt-1 text-xs leading-5 text-safe flex gap-1.5">
                <LogOut className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                {stage.exit}
              </p>
              {turnsHere.length > 0 && (
                <div className="mt-2 space-y-1 border-t border-border pt-2">
                  {turnsHere.map(t => {
                    const d = t.defense ?? assessDefense(t.userText);
                    return (
                      <div key={t.turnIndex} className="text-xs leading-5 text-muted-foreground">
                        <span className="text-foreground/80">你的回应：“{t.userText}”</span>
                        <span className="ml-1 text-primary">· {d.label}</span>
                        <span className="ml-1">（防守质量 {Math.round(d.quality * 100)}%）</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {firstStrongExit ? (
        <div className="rounded-control border border-safe/30 bg-safe-soft p-3 text-sm leading-6 text-safe">
          <strong>有效退出：</strong>
          第 {firstStrongExit.turnIndex + 1} 轮，你做出了“{firstStrongExit.defense?.label ?? assessDefense(firstStrongExit.userText).label}”动作。
          {firstStrongExit.turnIndex > 0
            ? '如果更早一轮完成核实或拒绝资产操作，暴露深度还可以进一步降低。'
            : '你在早期就切断了对方的推进空间。'}
        </div>
      ) : (
        <div className="rounded-control border border-danger/30 bg-danger-soft p-3 text-sm leading-6 text-danger">
          <strong>本次没有出现明确的有效退出动作。</strong>
          下次至少完成一次独立渠道核实，或明确拒绝转账、验证码、屏幕共享；发现异常时直接终止并拨打 96110。
        </div>
      )}

      {related.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold">
              <Brain className="h-4 w-4 text-primary" /> 同类真实案卷
            </h3>
            <Link href="/cases" className="text-xs text-primary hover:underline">查看全部 34 条 →</Link>
          </div>
          <div className="space-y-2">
            {related.map(c => (
              <a
                key={c.id}
                href={c.url}
                target="_blank"
                rel="noreferrer"
                className="block rounded-control bg-muted p-3 text-sm hover:bg-muted/70 transition"
              >
                <div className="font-medium leading-6">{c.caseTitle}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">{c.sourceName} · {c.publishedAt}</div>
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
