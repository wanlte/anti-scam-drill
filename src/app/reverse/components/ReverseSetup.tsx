'use client';

import { useState } from 'react';
import { ChevronDown, Play } from 'lucide-react';
import { REVERSE_SCENARIOS, type ReverseScenario } from '@/data/reverseScenarios';
import { CIVILIAN_PERSONAS } from '@/lib/engine/reverse';
import { getCivilianPersona } from '@/data/personas';
import { RANDOM_SENTINEL } from '@/lib/randomPick';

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
    <span className="inline-flex items-center gap-0.5" title={`难度 ${level}/3`}>
      {[1, 2, 3].map(i => (
        <span
          key={i}
          className={`h-1 w-2.5 ${i <= level ? 'bg-warning' : 'bg-neutral-200'}`}
        />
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
    <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
      {/* 页头：这一页的气质与 /train 相反——你不是受害者，你是出题的人。 */}
      <div className="reveal max-w-[44rem]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-tag border border-danger/50 px-2 py-0.5 text-[11px] font-semibold tracking-[0.14em] text-danger">
            攻方立场
          </span>
          <span className="font-mono text-[10.5px] tracking-wide text-neutral-500">
            视角反转 · 12 轮 · 你当诈骗者
          </span>
        </div>
        <h1 className="type-title mt-4">这一次，换你去骗人。</h1>
        <p className="type-lead mt-5">
          你要还原真实骗局的那条链：接触 → 信任 → 施压 → 索要资产。
          AI 扮演一个有防守意识的普通人，12 轮之内，你能让他转账吗？
        </p>
        <p className="mt-3 max-w-[34rem] border-l-2 border-danger/40 pl-4 text-[13px] leading-[1.85] text-muted-foreground">
          站到对面，才会看清每一步话术是怎么被设计出来的。所有反馈只用于识别和打断骗局，不提供任何诈骗教学。
        </p>

        <button
          type="button"
          onClick={() => setRuleOpen(v => !v)}
          className="mt-5 inline-flex items-center gap-1 text-[12.5px] text-foreground/70 transition-colors hover:text-accent"
        >
          胜负判定规则
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${ruleOpen ? 'rotate-180' : ''}`}
          />
        </button>
        {ruleOpen && (
          <div className="mt-3 max-w-[34rem] rounded-card border border-border bg-muted/60 p-4 text-[12.5px] leading-[1.85] text-muted-foreground">
            普通人三次要求核实、两次直接终止，或警惕值达到 10，你即失败；
            顺利推进多个话术阶段并触及资产层，才算演练成功。
          </div>
        )}
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_318px] lg:gap-10">
        <div className="reveal divide-y divide-border overflow-hidden rounded-card border border-border bg-card">
          {/* 01 剧本 */}
          <section className="p-6 md:p-7">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-[11px] tracking-wider text-neutral-500">01</span>
                <h2 className="text-[15px] font-medium leading-tight">选择诱导剧本</h2>
              </div>
              <span className="font-mono text-[10.5px] tracking-wide text-muted-foreground">
                {selected ? selected.title : '自由模式'}
              </span>
            </div>

            <div className="-mb-px -mr-px mt-5 grid border-t border-border sm:grid-cols-2">
              {REVERSE_SCENARIOS.map(s => {
                const active = selectedScenarioId === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSelectScenario(active ? null : s.id)}
                    aria-pressed={active}
                    className={`border-b border-r border-border border-l-2 p-3.5 text-left transition-colors ${
                      active
                        ? 'border-l-danger bg-danger-soft/40'
                        : 'border-l-transparent hover:bg-muted/70'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] leading-none">{s.emoji}</span>
                      <span
                        className={`text-[13px] ${active ? 'font-medium text-foreground' : ''}`}
                      >
                        {s.title}
                      </span>
                      <span className="ml-auto">
                        <DifficultyDots level={s.difficulty} />
                      </span>
                    </div>
                    <div className="mt-1 line-clamp-1 text-[11.5px] leading-relaxed text-muted-foreground">
                      {s.description}
                    </div>
                  </button>
                );
              })}
            </div>

            {selected && (
              <div className="mt-4 rounded-control bg-muted px-4 py-3.5">
                <dl className="divide-y divide-border/70 text-[12.5px] leading-[1.8]">
                  <div className="flex gap-3 pb-2">
                    <dt className="w-16 shrink-0 text-muted-foreground">诱导目标</dt>
                    <dd className="text-foreground/85">{selected.goal}</dd>
                  </div>
                  <div className="flex gap-3 py-2">
                    <dt className="w-16 shrink-0 text-muted-foreground">让对方做</dt>
                    <dd className="text-danger">{selected.target}</dd>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <dt className="w-16 shrink-0 text-muted-foreground">推荐手法</dt>
                    <dd className="text-foreground/85">{selected.tactics.join(' · ')}</dd>
                  </div>
                </dl>
                <details className="mt-2 border-t border-border/70 pt-2">
                  <summary className="cursor-pointer text-[11.5px] text-muted-foreground transition-colors hover:text-accent">
                    看剧本开场白
                  </summary>
                  <p className="mt-2 text-[12px] leading-[1.8] text-foreground/80">
                    {selected.opening}
                  </p>
                </details>
              </div>
            )}

            {/* 案卷模式：文字切换，不是第二组按钮 */}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3">
              <span className="font-mono text-[10.5px] tracking-wide text-neutral-500">案卷目标</span>
              {(
                [
                  ['random', '随机真实案卷'],
                  ['match-scenario', '匹配所选剧本'],
                ] as const
              ).map(([value, label]) => {
                const active = caseMode === value;
                const disabled = value === 'match-scenario' && !selected;
                return (
                  <button
                    key={value}
                    type="button"
                    disabled={disabled}
                    aria-pressed={active}
                    onClick={() => onCaseModeChange(value)}
                    className={`text-[12px] transition-colors disabled:opacity-40 ${
                      active
                        ? 'text-accent underline decoration-accent/40 underline-offset-4'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 02 对手 */}
          <section className="p-6 md:p-7">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-[11px] tracking-wider text-neutral-500">02</span>
                <h2 className="text-[15px] font-medium leading-tight">选择 AI 普通人</h2>
              </div>
              <span className="font-mono text-[10.5px] tracking-wide text-muted-foreground">
                {civilianId === RANDOM_SENTINEL ? '随机（开战时抽定）' : getCivilianPersona(civilianId).name}
              </span>
            </div>

            <div className="-mx-2 mt-4 border-t border-border">
              <button
                type="button"
                onClick={() => onSelectCivilian(RANDOM_SENTINEL)}
                aria-pressed={civilianId === RANDOM_SENTINEL}
                className={`flex w-full items-start gap-3 border-b border-border border-l-2 px-2 py-3 text-left transition-colors ${
                  civilianId === RANDOM_SENTINEL
                    ? 'border-l-danger bg-muted/50'
                    : 'border-l-transparent hover:bg-muted/60'
                }`}
              >
                <span className="mt-0.5 shrink-0 text-lg leading-none">🎲</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className={`text-[13px] ${civilianId === RANDOM_SENTINEL ? 'font-medium' : ''}`}>随机：开战时从全部普通人中抽定</span>
                    {civilianId === RANDOM_SENTINEL && (
                      <span className="shrink-0 font-mono text-[10px] tracking-wider text-danger">对战对象</span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[11.5px] leading-[1.7] text-muted-foreground">
                    对手身份不预设，开战瞬间从 4 位普通人中抽定
                  </div>
                </div>
              </button>
              {CIVILIAN_PERSONAS.map(p => {
                const profile = getCivilianPersona(p.id);
                const active = p.id === civilianId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectCivilian(p.id)}
                    aria-pressed={active}
                    className={`flex w-full items-start gap-3 border-b border-border border-l-2 px-2 py-3 text-left transition-colors last:border-b-0 ${
                      active
                        ? 'border-l-danger bg-muted/50'
                        : 'border-l-transparent hover:bg-muted/60'
                    }`}
                  >
                    <span className="mt-0.5 shrink-0 text-lg leading-none">{profile.avatar}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className={`text-[13px] ${active ? 'font-medium' : ''}`}>{p.label}</span>
                        {active && (
                          <span className="shrink-0 font-mono text-[10px] tracking-wider text-danger">
                            对战对象
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 line-clamp-2 text-[11.5px] leading-[1.7] text-muted-foreground">
                        弱点：{p.weakness}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* 右侧：开战前摘要 */}
        <aside className="reveal lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-card border border-border bg-card">
            <div className="border-b border-border p-5">
              <div className="type-eyebrow">开战设定</div>
              <dl className="mt-3 divide-y divide-border">
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="shrink-0 text-[12px] text-muted-foreground">剧本</dt>
                  <dd className="truncate text-right text-[12.5px]">
                    {selected ? selected.title : '自由模式'}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="shrink-0 text-[12px] text-muted-foreground">对手</dt>
                  <dd className="truncate text-right text-[12.5px]">
                    {civilianId === RANDOM_SENTINEL ? '随机（开战时抽定）' : getCivilianPersona(civilianId).name}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="shrink-0 text-[12px] text-muted-foreground">轮数上限</dt>
                  <dd className="tabular text-right text-[12.5px]">12 轮</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="shrink-0 text-[12px] text-muted-foreground">失败条件</dt>
                  <dd className="text-right text-[12.5px] text-danger">警惕值 ≥ 10</dd>
                </div>
              </dl>
            </div>

            <div className="p-5">
              <button
                type="button"
                onClick={onStart}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-control bg-primary px-6 text-[15px] font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark active:translate-y-px"
              >
                <Play className="h-4 w-4" />
                开始挑战
              </button>
              <p className="mt-4 border-t border-border pt-3 font-mono text-[10.5px] leading-relaxed tracking-wide text-neutral-500">
                每局结束自动存本地
                <br />
                历史记录可随时回看
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
