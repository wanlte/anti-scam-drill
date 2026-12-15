'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Dices, Eye, EyeOff, UserRound } from 'lucide-react';
import { SCENARIOS, pickRandomScenarioId } from '@/data/scenarios';
import {
  LEARNER_PERSONAS,
  getAllScammerPersonas,
  getDefaultPersona,
} from '@/data/personas';
import { buildDrillUrl, type DrillMode } from '@/lib/drill/config';
import { RANDOM_SENTINEL, resolveTrainPersonaId } from '@/lib/randomPick';

const TURN_PRESETS = [
  { value: 0, label: '跟随场景', hint: '完整剧情' },
  { value: 3, label: '3 轮', hint: '快速体验' },
  { value: 5, label: '5 轮', hint: '推荐' },
  { value: 7, label: '7 轮', hint: '深入施压' },
];

const MODES: { id: DrillMode; label: string; description: string; icon: typeof Dices }[] = [
  { id: 'random-blind', label: '随机盲抽', description: '全程隐藏场景与对方身份，报告揭晓', icon: EyeOff },
  { id: 'random-visible', label: '随机但明示', description: '随机抽场景，开始后知道正在面对谁', icon: Eye },
  { id: 'fixed', label: '自己选场景', description: '从全部高发场景中指定一个', icon: UserRound },
];

const MODE_LABEL: Record<DrillMode, string> = {
  'random-blind': '随机盲抽',
  'random-visible': '随机但明示',
  fixed: '自己选场景',
};

export interface TrainSetupInitial {
  scenarioId?: string;
  blind?: boolean;
  learnerId?: string;
  personaId?: string;
  maxTurns?: number;
}

/** 章节头：等宽序号 + 标题 + 右侧当前取值。像档案的分项条款。 */
function SectionHead({ index, title, value }: { index: string; title: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <div className="flex items-baseline gap-3">
        <span className="font-mono text-[11px] tracking-wider text-neutral-500">{index}</span>
        <h2 className="text-[15px] font-medium leading-tight">{title}</h2>
      </div>
      <span className="shrink-0 truncate font-mono text-[10.5px] tracking-wide text-muted-foreground">
        {value}
      </span>
    </div>
  );
}

export default function TrainSetup({ initial }: { initial: TrainSetupInitial }) {
  const router = useRouter();
  const [mode, setMode] = useState<DrillMode>(
    initial.scenarioId ? (initial.blind ? 'random-blind' : 'fixed') : 'random-blind',
  );
  const [fixedScenario, setFixedScenario] = useState(initial.scenarioId ?? SCENARIOS[0].id);
  const [learnerId, setLearnerId] = useState(initial.learnerId ?? 'student');
  const [personaId, setPersonaId] = useState(initial.personaId ?? 'scenario-default');
  const [maxTurns, setMaxTurns] = useState(initial.maxTurns ?? 5);

  const selectedScenario = SCENARIOS.find(s => s.id === fixedScenario) ?? SCENARIOS[0];
  const scammerPersonas = getAllScammerPersonas();
  const effectivePersona = personaId === 'scenario-default' || personaId === RANDOM_SENTINEL
    ? getDefaultPersona(selectedScenario.id)
    : scammerPersonas.find(p => p.id === personaId);
  const learner = LEARNER_PERSONAS.find(p => p.id === learnerId);

  function start() {
    const scenarioId = mode === 'fixed'
      ? fixedScenario
      : mode === 'random-visible' && initial.scenarioId && !initial.blind
        ? initial.scenarioId
        : pickRandomScenarioId();
    // 随机身份在「点开始」时落定并写入 URL：ChatStream/store/报告页拿到的永远是具体画像 id
    const resolvedPersonaId = resolveTrainPersonaId(
      personaId,
      scammerPersonas.map(p => p.id),
      { exclude: getDefaultPersona(scenarioId).id },
    );
    router.push(buildDrillUrl({
      mode,
      scenarioId,
      learnerId,
      personaId: resolvedPersonaId,
      maxTurns,
    }));
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
      {/* 页头：先说清"你要面对什么"，再说"能调什么"。 */}
      <div className="reveal max-w-[44rem]">
        <div className="type-eyebrow">演练配置 · 开始之前</div>
        <h1 className="type-title mt-3">你接下来的对手，是随机抽出来的。</h1>
        <p className="type-lead mt-5">
          场景从全部高发骗局里盲抽一个，进入对话前不会告诉你是哪一种。
          真实来电也从不先报类型——这一局考的不是你背没背套路，是当场听不听得出来。
        </p>
      </div>

      {/* 核心设定：场景不可选。用一条朱砂竖线单独讲，不塞进正文当附注。 */}
      <div className="reveal mt-8 max-w-[44rem] border-l-2 border-accent/50 pl-4">
        <p className="text-sm leading-[1.85] text-muted-foreground">
          下面能调的只有<span className="text-foreground">你的身份</span>、
          <span className="text-foreground">对方的话术风格</span>和
          <span className="text-foreground">对话轮数</span>。
          想指定骗局类型，需要主动切到「自己选场景」——但那样就失去了盲抽的意义。
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_318px] lg:gap-10">
        {/* ================= 左：四节配置，一处边框 + 1px 分隔线 ================= */}
        <div className="reveal divide-y divide-border overflow-hidden rounded-card border border-border bg-card">
          {/* 01 抽题方式 */}
          <section className="p-6 md:p-7">
            <SectionHead index="01" title="抽题方式" value={MODE_LABEL[mode]} />

            <div className="-mb-px -mr-px mt-5 grid border-t border-border sm:grid-cols-3">
              {MODES.map(item => {
                const Icon = item.icon;
                const active = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMode(item.id)}
                    aria-pressed={active}
                    className={`border-b border-r border-border p-4 text-left transition-colors ${
                      active ? 'bg-primary-soft/60' : 'hover:bg-muted/70'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Icon
                        className={`h-4 w-4 ${active ? 'text-accent' : 'text-neutral-500'}`}
                      />
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          active ? 'bg-accent' : 'bg-neutral-300'
                        }`}
                      />
                    </div>
                    <div className="mt-3 text-[13.5px] font-medium">{item.label}</div>
                    <div className="mt-1 text-[12px] leading-[1.7] text-muted-foreground">
                      {item.description}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 仅在「自己选场景」下展开：用分行列表，不给每个场景套一张卡 */}
            {mode === 'fixed' && (
              <div className="-mx-2 mt-4 border-t border-border">
                {SCENARIOS.map(s => {
                  const active = fixedScenario === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setFixedScenario(s.id)}
                      aria-pressed={active}
                      className={`flex w-full items-baseline justify-between gap-3 border-b border-border px-2 py-2.5 text-left transition-colors last:border-b-0 ${
                        active ? 'text-accent' : 'text-foreground hover:bg-muted/60'
                      }`}
                    >
                      <span className="text-[13px] leading-snug">{s.title}</span>
                      <span className="shrink-0 font-mono text-[10.5px] tracking-wide text-neutral-500">
                        {s.evidence.fraudType}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {mode === 'random-visible' && (
              <p className="mt-4 text-[12px] leading-[1.75] text-muted-foreground">
                每次点开始都会重新抽一个场景，并在对话中显示名称。适合熟悉界面，不适合测真实反应。
              </p>
            )}
            {mode === 'random-blind' && (
              <p className="mt-4 text-[12px] leading-[1.75] text-muted-foreground">
                场景名称与对方身份会一直隐藏到演练结束，报告里才揭晓。
              </p>
            )}
          </section>

          {/* 02 身份 */}
          <section className="p-6 md:p-7">
            <SectionHead index="02" title="你在这个场景里的身份" value={learner?.label ?? '—'} />

            <div className="-mb-px -mr-px mt-5 grid grid-cols-2 border-t border-border sm:grid-cols-4">
              {LEARNER_PERSONAS.map(p => {
                const active = learnerId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setLearnerId(p.id)}
                    aria-pressed={active}
                    title={p.description}
                    className={`border-b border-r border-border px-3 py-4 text-center transition-colors ${
                      active ? 'bg-primary-soft/60' : 'hover:bg-muted/70'
                    }`}
                  >
                    <span className="block text-xl leading-none">{p.avatar}</span>
                    <span
                      className={`mt-2 block text-[12.5px] ${
                        active ? 'font-medium text-foreground' : 'text-muted-foreground'
                      }`}
                    >
                      {p.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="mt-4 text-[12px] leading-[1.75] text-muted-foreground">
              {learner?.description} 身份只影响对方的措辞与切入角度，不改变任何安全规则。
            </p>
          </section>

          {/* 03 话术风格 */}
          <section className="p-6 md:p-7">
            <SectionHead
              index="03"
              title="对方的话术风格"
              value={personaId === RANDOM_SENTINEL ? '🎲 随机 · 开局抽定' : (effectivePersona?.name ?? '场景默认')}
            />

            {/* 话术风格条目多（十余个），限高滚动，避免把主 CTA 顶到屏幕外 */}
            <div className="-mx-2 mt-4 max-h-[19rem] overflow-y-auto border-t border-border">
              {[
                { id: RANDOM_SENTINEL, avatar: '🎲', name: '随机：开局时从全部话术风格中抽定' },
                { id: 'scenario-default', avatar: '◎', name: `场景默认：${getDefaultPersona(selectedScenario.id).name}` },
                ...scammerPersonas.map(p => ({ id: p.id, avatar: p.avatar, name: p.name })),
              ].map(item => {
                const active = personaId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPersonaId(item.id)}
                    aria-pressed={active}
                    className={`flex min-h-11 w-full items-center gap-3 border-b border-border border-l-2 px-2 py-2.5 text-left transition-colors last:border-b-0 ${
                      active
                        ? 'border-l-accent bg-muted/50 text-foreground'
                        : 'border-l-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                    }`}
                  >
                    <span className="w-4 shrink-0 text-center text-[13px] leading-none">
                      {item.avatar}
                    </span>
                    <span className={`text-[13px] ${active ? 'font-medium' : ''}`}>{item.name}</span>
                    {active && (
                      <span className="ml-auto font-mono text-[10px] tracking-wider text-accent">
                        已选
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {effectivePersona && (
              <p className="mt-4 text-[12px] leading-[1.75] text-muted-foreground">
                {effectivePersona.tone}
              </p>
            )}
          </section>

          {/* 04 轮数 */}
          <section className="p-6 md:p-7">
            <SectionHead
              index="04"
              title="对话轮数"
              value={maxTurns === 0 ? '跟随场景' : `${maxTurns} 轮`}
            />

            <div className="-mb-px -mr-px mt-5 grid grid-cols-2 border-t border-border sm:grid-cols-4">
              {TURN_PRESETS.map(t => {
                const active = maxTurns === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setMaxTurns(t.value)}
                    aria-pressed={active}
                    className={`border-b border-r border-border px-3 py-3.5 text-left transition-colors ${
                      active ? 'bg-primary-soft/60' : 'hover:bg-muted/70'
                    }`}
                  >
                    <span className={`tabular block text-[15px] ${active ? 'font-medium' : ''}`}>
                      {t.label}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">{t.hint}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* ================= 右：本局设定摘要 + 唯一主动作 ================= */}
        <aside className="reveal lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-card border border-border bg-card">
            <div className="border-b border-border p-5">
              <div className="type-eyebrow">本局设定</div>
              <dl className="mt-3 divide-y divide-border">
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="shrink-0 text-[12px] text-muted-foreground">抽题</dt>
                  <dd className="truncate text-right text-[12.5px]">{MODE_LABEL[mode]}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="shrink-0 text-[12px] text-muted-foreground">我的身份</dt>
                  <dd className="truncate text-right text-[12.5px]">{learner?.label ?? '—'}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="shrink-0 text-[12px] text-muted-foreground">对方</dt>
                  <dd className="truncate text-right text-[12.5px]">
                    {effectivePersona?.name ?? '场景默认'}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="shrink-0 text-[12px] text-muted-foreground">轮数</dt>
                  <dd className="tabular text-right text-[12.5px]">
                    {maxTurns === 0 ? '跟随场景' : `${maxTurns} 轮`}
                  </dd>
                </div>
                {mode === 'fixed' && (
                  <div className="flex items-baseline justify-between gap-3 py-2">
                    <dt className="shrink-0 text-[12px] text-muted-foreground">场景</dt>
                    <dd className="truncate text-right text-[12.5px] text-accent">
                      {selectedScenario.title}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="p-5">
              <button
                type="button"
                onClick={start}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-control bg-primary px-6 text-[15px] font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark active:translate-y-px"
              >
                {mode.startsWith('random') ? (
                  <Dices className="h-4 w-4" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
                {mode === 'fixed' ? '开始指定场景演练' : '抽一个场景，开始'}
              </button>

              {/* 次要动作只做文字链接，不给第二个按钮 */}
              <button
                type="button"
                onClick={() => {
                  setMode('random-blind');
                  setLearnerId('student');
                  setPersonaId('scenario-default');
                  setMaxTurns(5);
                }}
                className="mt-3 w-full text-center text-[12px] text-muted-foreground transition-colors hover:text-accent"
              >
                恢复默认配置
              </button>

              <p className="mt-4 border-t border-border pt-3 font-mono text-[10.5px] leading-relaxed tracking-wide text-neutral-500">
                无需注册 · 数据不出浏览器
                <br />
                结束后出可解释报告
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
