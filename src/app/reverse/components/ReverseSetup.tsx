'use client';

import { useState } from 'react';
import { ChevronDown, Play } from 'lucide-react';
import { REVERSE_SCENARIOS, type ReverseScenario } from '@/data/reverseScenarios';
import { CIVILIAN_PERSONAS } from '@/lib/engine/reverse';
import { getCivilianPersona } from '@/data/personas';

interface Props {
  selectedScenarioId: string | null;
  onSelectScenario: (id: string | null) => void;
  civilianId: string;
  onSelectCivilian: (id: string) => void;
  caseMode: 'random' | 'match-scenario';
  onCaseModeChange: (mode: 'random' | 'match-scenario') => void;
  onStart: () => void;
}

function DifficultyDots({ level }: { level: number }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3].map(i => (
        <span key={i} className={`h-1.5 w-1.5 rounded-full ${i <= level ? 'bg-warning' : 'bg-neutral-200'}`} />
      ))}
    </span>
  );
}

export function ReverseSetup({
  selectedScenarioId,
  onSelectScenario,
  civilianId,
  onSelectCivilian,
  caseMode,
  onCaseModeChange,
  onStart,
}: Props) {
  const [ruleOpen, setRuleOpen] = useState(false);
  const selected: ReverseScenario | null = selectedScenarioId
    ? REVERSE_SCENARIOS.find(s => s.id === selectedScenarioId) ?? null
    : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      {/* 页头 */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight mb-2">反转挑战 · 你当诈骗者</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          还原真实骗局的「接触 → 信任 → 施压 → 资产索取」链路，12 轮内看 AI 普通人会不会上当。
        </p>
        <button
          type="button"
          onClick={() => setRuleOpen(v => !v)}
          className="mt-2 inline-flex items-center gap-1 text-xs text-primary hover:underline underline-offset-2"
        >
          玩法说明
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${ruleOpen ? 'rotate-180' : ''}`} />
        </button>
        {ruleOpen && (
          <div className="mt-2 rounded-card border border-border bg-muted/40 p-3 text-xs leading-5 text-muted-foreground">
            普通人三次要求核实、两次直接终止，或警惕值达到 10，你即失败；顺利推进多个话术阶段并触及资产层才算演练成功。
            所有教练反馈只用于识别和打断骗局，不提供任何诈骗教学。
          </div>
        )}
      </div>

      {/* 卡片 1 · 剧本 */}
      <section className="mb-5 rounded-card border border-border bg-card p-4">
        <h2 className="mb-3 text-sm font-medium">
          选择诱导剧本
          <span className="ml-2 text-xs font-normal text-muted-foreground">不选则进入自由模式</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {REVERSE_SCENARIOS.map(s => {
            const active = selectedScenarioId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectScenario(active ? null : s.id)}
                className={`text-left rounded-control border p-3 transition ${
                  active
                    ? 'border-primary bg-primary/5'
                    : 'border-border bg-card hover:border-primary/40'
                }`}
              >
                <div className="mb-1 flex items-center gap-2">
                  <span className="text-lg leading-none">{s.emoji}</span>
                  <span className="text-sm font-medium">{s.title}</span>
                  <span className="ml-auto"><DifficultyDots level={s.difficulty} /></span>
                </div>
                <div className="line-clamp-1 text-xs text-muted-foreground">{s.description}</div>
              </button>
            );
          })}
        </div>

        {/* 选中剧本详情 */}
        {selected && (
          <div className="mt-3 space-y-1.5 rounded-control bg-muted/40 p-3 text-xs leading-relaxed">
            <div className="text-muted-foreground"><strong className="text-foreground">诱导目标：</strong>{selected.goal}</div>
            <div className="text-muted-foreground"><strong className="text-foreground">让对方做：</strong>{selected.target}</div>
            <div className="text-muted-foreground"><strong className="text-foreground">推荐手法：</strong>{selected.tactics.join(' · ')}</div>
            <details className="text-muted-foreground">
              <summary className="cursor-pointer text-primary hover:underline">剧本开场白</summary>
              <p className="mt-1 rounded-control bg-card p-2">{selected.opening}</p>
            </details>
          </div>
        )}

        {/* 案卷模式 */}
        <div className="mt-3 flex items-center gap-2 border-t border-border/60 pt-3 text-xs">
          <span className="text-muted-foreground">案卷目标：</span>
          {([
            ['random', '随机真实案卷'],
            ['match-scenario', '匹配所选剧本'],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              disabled={value === 'match-scenario' && !selected}
              onClick={() => onCaseModeChange(value)}
              className={`rounded-full border px-3 py-1 transition disabled:opacity-40 ${
                caseMode === value
                  ? 'border-primary bg-primary/5 text-primary'
                  : 'border-border text-muted-foreground hover:border-primary/40'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* 卡片 2 · 普通人 */}
      <section className="mb-6 rounded-card border border-border bg-card p-4">
        <h2 className="mb-3 text-sm font-medium">选择 AI 普通人</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {CIVILIAN_PERSONAS.map(p => {
            const profile = getCivilianPersona(p.id);
            const active = p.id === civilianId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectCivilian(p.id)}
                className={`flex items-start gap-3 rounded-control border p-3 text-left transition ${
                  active
                    ? 'border-primary bg-primary/5'
                    : 'border-border bg-card hover:border-primary/40'
                }`}
              >
                <span className="text-2xl leading-none">{profile.avatar}</span>
                <div className="min-w-0">
                  <div className="text-sm font-medium">{p.label}</div>
                  <div className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                    弱点：{p.weakness}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 通栏 CTA */}
      <button
        type="button"
        onClick={onStart}
        className="flex w-full items-center justify-center gap-2 rounded-control bg-primary px-6 py-3 font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark"
      >
        <Play className="h-4 w-4" />
        开始挑战
      </button>
    </div>
  );
}
