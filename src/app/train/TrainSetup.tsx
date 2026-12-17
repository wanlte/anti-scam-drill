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
import { useMountState } from '@/lib/hooks/useMountState';
import { RANDOM_SENTINEL, resolveTrainPersonaId } from '@/lib/randomPick';
import { PersonaPicker } from '@/components/PersonaPicker';
import { RadarPersonaDraw } from '@/components/persona/RadarPersonaDraw';
import '@/components/persona/radar-persona.css';
import { ProfileCard } from '@/components/profile/profile-card';
import { ScenarioProfileCard } from '@/components/profile/scenario-profile-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Disclosure } from '@/components/ui/disclosure';
import { NightCard } from '@/components/ui/night-card';
import { RadioCards } from '@/components/ui/radio-cards';
import { SegmentedControl } from '@/components/ui/segmented-control';

const TURN_PRESETS = [
  { value: 0, label: '跟随场景' },
  { value: 3, label: '3 轮' },
  { value: 5, label: '5 轮' },
  { value: 7, label: '7 轮' },
];

const MODES: { id: DrillMode; label: string; description: string; icon: typeof Dices }[] = [
  { id: 'random-blind', label: '随机盲抽', description: '场景与对方身份直到报告才揭晓', icon: EyeOff },
  { id: 'random-visible', label: '随机但明示', description: '随机抽题，开局后知道对手是谁', icon: Eye },
  { id: 'fixed', label: '自己选场景', description: '从全部高发场景中指定', icon: UserRound },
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
  openPersonaPicker?: boolean;
}

function SectionHead({ index, title, value }: { index: string; title: string; value: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <div className="flex min-w-0 items-baseline gap-3">
        <span className="font-mono text-xs tracking-wider text-[var(--moon-faint)]">{index}</span>
        <h2 className="text-[15px] font-medium leading-tight">{title}</h2>
      </div>
      <span className="min-w-0 max-w-full truncate font-mono text-xs tracking-wide text-[var(--moon-dim)]">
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
  // 雷达抽定的画像 id：随机模式下点「抽取」后落定到这里，start 时直接用它，不再二次随机。
  // null 表示尚未抽取（或用户改选了具体画像/随机）。
  const [drawnPersonaId, setDrawnPersonaId] = useState<string | null>(null);
  const [personaPickerOpen, setPersonaPickerOpen] = useMountState<boolean>(
    () => initial.openPersonaPicker ?? false,
    false,
  );

  const selectedScenario = SCENARIOS.find(s => s.id === fixedScenario) ?? SCENARIOS[0];
  const scammerPersonas = getAllScammerPersonas();
  const scenarioDefault = getDefaultPersona(selectedScenario.id);
  const effectivePersona = personaId === 'scenario-default'
    ? scenarioDefault
    : scammerPersonas.find(p => p.id === personaId);
  const isRandomPersona = personaId === RANDOM_SENTINEL;
  const learner = LEARNER_PERSONAS.find(p => p.id === learnerId) ?? LEARNER_PERSONAS[0];

  function start() {
    const scenarioId = mode === 'fixed'
      ? fixedScenario
      : mode === 'random-visible' && initial.scenarioId && !initial.blind
        ? initial.scenarioId
        : pickRandomScenarioId();
    // 随机画像优先用雷达已抽定的 id；未抽定时才在开战那一刻落定（保持既有盲抽语义）。
    const resolvedPersonaId = drawnPersonaId && scammerPersonas.some(p => p.id === drawnPersonaId)
      ? drawnPersonaId
      : resolveTrainPersonaId(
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
    <div className="mx-auto max-w-5xl px-5 py-8 md:py-10">
      <div className="reveal">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="gold">演练配置</Badge>
          <span className="type-meta text-[var(--moon-faint)]">场景随机抽取 · 身份与话术可调</span>
        </div>
        <h1 className="type-h2 mt-3">开局前，只定三件事。</h1>
        <p className="type-body mt-2 text-[var(--moon-dim)]">
          场景从高发骗局里随机抽；你的身份、对方的话术风格和轮数由你决定。
        </p>
      </div>

      <div className="mt-6 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6">
        <div className="reveal flex min-w-0 flex-col gap-4">
          <NightCard pad={24}>
            <SectionHead index="01" title="抽题方式" value={MODE_LABEL[mode]} />
            <RadioCards
              name="drill-mode"
              label="抽题方式"
              value={mode}
              onChange={v => setMode(v as DrillMode)}
              options={MODES.map(item => ({
                value: item.id,
                label: item.label,
                description: item.description,
                icon: <item.icon className="h-4 w-4" aria-hidden />,
              }))}
              className="mt-4 sm:grid-cols-3"
            />

            {mode === 'fixed' && (
              <div className="mt-4 min-w-0">
                <RadioCards
                  name="fixed-scenario"
                  label="选择场景"
                  value={fixedScenario}
                  onChange={setFixedScenario}
                  options={SCENARIOS.map(s => ({
                    value: s.id,
                    label: s.title,
                    description: s.evidence.fraudType,
                  }))}
                  className="mt-1 max-h-64 overflow-y-auto pr-1"
                />
                <ScenarioProfileCard
                  className="mt-3"
                  eyebrow="已选场景"
                  title={selectedScenario.title}
                  badge={selectedScenario.evidence.fraudType}
                  summary={selectedScenario.goal}
                  facts={[{ label: '轮数', value: `${selectedScenario.maxTurns} 轮` }]}
                  footer={
                    <Disclosure
                      items={[
                        {
                          id: 'train-opening',
                          title: '看剧本开场白',
                          content: <span className="break-words">{selectedScenario.opening}</span>,
                        },
                      ]}
                    />
                  }
                />
              </div>
            )}
          </NightCard>

          <NightCard pad={24}>
            <SectionHead index="02" title="你在这个场景里的身份" value={learner.label} />
            <RadioCards
              name="learner"
              label="你的身份"
              value={learnerId}
              onChange={setLearnerId}
              options={LEARNER_PERSONAS.map(p => ({
                value: p.id,
                label: `${p.avatar} ${p.label}`,
              }))}
              className="mt-4 sm:grid-cols-2"
            />
            <ProfileCard
              className="mt-3"
              dense
              avatar={learner.avatar}
              name={learner.label}
              role="你的身份"
              story={learner.description}
            />
          </NightCard>

          <NightCard pad={24}>
            <SectionHead
              index="03"
              title="对方的话术风格"
              value={
                isRandomPersona
                  ? (drawnPersonaId
                      ? (mode === 'random-blind'
                          ? '🔒 已锁定 · 报告揭晓'
                          : `🎲 已抽中 · ${scammerPersonas.find(p => p.id === drawnPersonaId)?.name ?? ''}`)
                      : '🎲 随机 · 待抽取')
                  : (effectivePersona?.name ?? scenarioDefault.name)
              }
            />
            {isRandomPersona ? (
              <div className="mt-4">
                <RadarPersonaDraw
                  candidates={scammerPersonas.map(p => ({ id: p.id, avatar: p.avatar, name: p.name }))}
                  blind={mode === 'random-blind'}
                  tone="gold"
                  label="诈骗者画像"
                  drawnId={drawnPersonaId}
                  onDrawn={setDrawnPersonaId}
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<UserRound className="h-4 w-4" aria-hidden />}
                    onClick={() => setPersonaPickerOpen(true)}
                  >
                    {drawnPersonaId ? '改用自选画像' : '自定义画像'}
                  </Button>
                </div>
              </div>
            ) : effectivePersona ? (
              <ProfileCard
                className="mt-4"
                dense
                avatar={effectivePersona.avatar}
                name={effectivePersona.name}
                role={personaId === 'scenario-default' ? '场景默认' : '自选画像'}
                meta={`${effectivePersona.age} · ${effectivePersona.tone}`}
                story={effectivePersona.backstory}
                catchphrases={effectivePersona.catchphrases}
                footer={
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<UserRound className="h-4 w-4" aria-hidden />}
                    onClick={() => setPersonaPickerOpen(true)}
                  >
                    更换画像
                  </Button>
                }
              />
            ) : (
              <ProfileCard
                className="mt-4"
                dense
                avatar="◎"
                name="未找到该画像"
                role="话术风格"
                story="当前链接里的画像 id 不存在，开始时会回退到场景默认画像。"
                footer={
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<UserRound className="h-4 w-4" aria-hidden />}
                    onClick={() => setPersonaPickerOpen(true)}
                  >
                    重新选择
                  </Button>
                }
              />
            )}
          </NightCard>

          <NightCard pad={24}>
            <SectionHead
              index="04"
              title="对话轮数"
              value={maxTurns === 0 ? '跟随场景' : `${maxTurns} 轮`}
            />
            <SegmentedControl
              label="对话轮数"
              value={String(maxTurns)}
              onChange={v => setMaxTurns(Number(v))}
              items={TURN_PRESETS.map(t => ({ value: String(t.value), label: t.label }))}
              className="mt-4 w-full"
            />
            <p className="mt-2 text-xs leading-relaxed text-[var(--moon-dim)]">
              「跟随场景」按剧本完整轮数进行；5 轮是推荐值。
            </p>
          </NightCard>
        </div>

        <aside className="reveal lg:sticky lg:top-20 lg:self-start">
          <NightCard pad={16}>
            <div className="type-eyebrow">本局设定</div>
            <dl className="mt-2 divide-y divide-[var(--night-line)]">
              <div className="flex items-baseline justify-between gap-3 py-2">
                <dt className="shrink-0 text-xs text-[var(--moon-dim)]">抽题</dt>
                <dd className="min-w-0 truncate text-right text-sm">{MODE_LABEL[mode]}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 py-2">
                <dt className="shrink-0 text-xs text-[var(--moon-dim)]">我的身份</dt>
                <dd className="min-w-0 truncate text-right text-sm">{learner.label}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 py-2">
                <dt className="shrink-0 text-xs text-[var(--moon-dim)]">对方</dt>
                <dd className="min-w-0 truncate text-right text-sm">
                  {isRandomPersona
                    ? (drawnPersonaId
                        ? (mode === 'random-blind'
                            ? '🔒 已锁定 · 报告揭晓'
                            : `🎲 ${scammerPersonas.find(p => p.id === drawnPersonaId)?.name ?? '已抽定'}`)
                        : '🎲 随机 · 待抽取')
                    : (effectivePersona?.name ?? '场景默认')}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 py-2">
                <dt className="shrink-0 text-xs text-[var(--moon-dim)]">轮数</dt>
                <dd className="tabular min-w-0 truncate text-right text-sm">
                  {maxTurns === 0 ? '跟随场景' : `${maxTurns} 轮`}
                </dd>
              </div>
              {mode === 'fixed' && (
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="shrink-0 text-xs text-[var(--moon-dim)]">场景</dt>
                  <dd className="min-w-0 truncate text-right text-sm text-[var(--gold)]">
                    {selectedScenario.title}
                  </dd>
                </div>
              )}
            </dl>

            <div className="mt-3 flex flex-col gap-2">
              <Button
                size="lg"
                className="w-full"
                icon={mode.startsWith('random') ? <Dices className="h-4 w-4" aria-hidden /> : <ArrowRight className="h-4 w-4" aria-hidden />}
                onClick={start}
              >
                {mode === 'fixed' ? '开始指定场景演练' : '抽一个场景，开始'}
              </Button>
              <Button
                variant="text"
                size="sm"
                className="w-full"
                onClick={() => {
                  setMode('random-blind');
                  setFixedScenario(SCENARIOS[0].id);
                  setLearnerId('student');
                  setPersonaId('scenario-default');
                  setDrawnPersonaId(null);
                  setMaxTurns(5);
                }}
              >
                恢复默认配置
              </Button>
            </div>
            <p className="mt-3 border-t border-[var(--night-line)] pt-3 font-mono text-xs leading-relaxed tracking-wide text-[var(--moon-faint)]">
              无需注册 · 数据不出浏览器
              <br />
              结束后出可解释报告
            </p>
          </NightCard>
        </aside>
      </div>

      <PersonaPicker
        open={personaPickerOpen}
        onClose={() => setPersonaPickerOpen(false)}
        value={personaId}
        onSelect={(id) => {
          setPersonaId(id);
          setDrawnPersonaId(null); // 选随机后需重新抽取；选具体画像则清除旧抽定值
        }}
        defaultPersonaName={scenarioDefault.name}
        allowRandom
      />
    </div>
  );
}
