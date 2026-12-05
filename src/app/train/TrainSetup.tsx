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

const TURN_PRESETS = [
  { value: 0, label: '跟随场景', hint: '完整剧情' },
  { value: 3, label: '3 轮', hint: '快速体验' },
  { value: 5, label: '5 轮', hint: '推荐' },
  { value: 7, label: '7 轮', hint: '深入施压' },
];

const MODES: { id: DrillMode; label: string; description: string; icon: typeof Dices }[] = [
  { id: 'random-blind', label: '随机盲抽', description: '全程隐藏场景与对方身份，报告揭晓', icon: EyeOff },
  { id: 'random-visible', label: '随机但明示', description: '随机抽场景，开始后知道正在面对谁', icon: Eye },
  { id: 'fixed', label: '自己选场景', description: '从 5 个高发类型中指定一个', icon: UserRound },
];

export interface TrainSetupInitial {
  scenarioId?: string;
  blind?: boolean;
  learnerId?: string;
  personaId?: string;
  maxTurns?: number;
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
  const effectivePersona = personaId === 'scenario-default'
    ? getDefaultPersona(selectedScenario.id)
    : scammerPersonas.find(p => p.id === personaId);

  function start() {
    const scenarioId = mode === 'fixed'
      ? fixedScenario
      : mode === 'random-visible' && initial.scenarioId && !initial.blind
        ? initial.scenarioId
        : pickRandomScenarioId();
    router.push(buildDrillUrl({
      mode,
      scenarioId,
      learnerId,
      personaId,
      maxTurns,
    }));
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:py-12 space-y-5">
      <div className="text-center">
        <div className="inline-flex items-center rounded-tag bg-primary-soft px-3 py-1 text-xs font-medium text-primary mb-3">
          演练前配置 · 均可使用默认值
        </div>
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">先设定情境，再开始演练</h1>
        <p className="mt-2 text-sm text-muted-foreground leading-6">
          身份只影响代入感和沟通方式，不改变安全规则。不想逐项选择，直接使用默认配置开始即可。
        </p>
      </div>

      <section className="rounded-card border border-border bg-card p-5 space-y-3">
        <h2 className="text-sm font-semibold">1. 选择场景方式</h2>
        <div className="grid sm:grid-cols-3 gap-2">
          {MODES.map(item => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                aria-pressed={active}
                className={`rounded-control border p-3 text-left transition ${
                  active ? 'border-primary bg-primary/5 ring-2 ring-primary/10' : 'border-border hover:border-primary/40'
                }`}
              >
                <Icon className={`h-4 w-4 mb-2 ${active ? 'text-primary' : 'text-muted-foreground'}`} />
                <div className="text-sm font-medium">{item.label}</div>
                <div className="mt-1 text-xs leading-5 text-muted-foreground">{item.description}</div>
              </button>
            );
          })}
        </div>

        {mode === 'fixed' && (
          <div className="grid sm:grid-cols-2 gap-2 pt-1">
            {SCENARIOS.map(s => (
              <button
                key={s.id}
                type="button"
                onClick={() => setFixedScenario(s.id)}
                aria-pressed={fixedScenario === s.id}
                className={`rounded-control border px-3 py-2.5 text-left text-sm transition ${
                  fixedScenario === s.id ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:bg-muted'
                }`}
              >
                {s.title}
                <span className="block text-[11px] text-muted-foreground mt-0.5">{s.evidence.fraudType}</span>
              </button>
            ))}
          </div>
        )}
        {mode === 'random-visible' && (
          <p className="text-xs text-muted-foreground">每次点击开始都会重新随机抽一个场景，并在对话中显示名称。</p>
        )}
      </section>

      <section className="rounded-card border border-border bg-card p-5 space-y-3">
        <h2 className="text-sm font-semibold">2. 选择我的身份</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {LEARNER_PERSONAS.map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => setLearnerId(p.id)}
              aria-pressed={learnerId === p.id}
              title={p.description}
              className={`rounded-control border px-3 py-3 text-center transition ${
                learnerId === p.id ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:border-primary/40'
              }`}
            >
              <span className="block text-2xl mb-1">{p.avatar}</span>
              <span className="text-xs font-medium">{p.label}</span>
            </button>
          ))}
        </div>
        <p className="text-xs leading-5 text-muted-foreground">
          {LEARNER_PERSONAS.find(p => p.id === learnerId)?.description}
        </p>
      </section>

      <section className="rounded-card border border-border bg-card p-5 space-y-3">
        <h2 className="text-sm font-semibold">3. 选择对方话术风格</h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPersonaId('scenario-default')}
            aria-pressed={personaId === 'scenario-default'}
            className={`rounded-full border px-3 py-1.5 text-xs transition ${
              personaId === 'scenario-default' ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:border-primary/40'
            }`}
          >
            场景默认：{getDefaultPersona(selectedScenario.id).name}
          </button>
          {scammerPersonas.map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPersonaId(p.id)}
              aria-pressed={personaId === p.id}
              title={p.tone}
              className={`rounded-full border px-3 py-1.5 text-xs transition ${
                personaId === p.id ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:border-primary/40'
              }`}
            >
              {p.avatar} {p.name}
            </button>
          ))}
        </div>
        {effectivePersona && (
          <p className="text-xs leading-5 text-muted-foreground">{effectivePersona.tone}</p>
        )}
      </section>

      <section className="rounded-card border border-border bg-card p-5 space-y-3">
        <h2 className="text-sm font-semibold">4. 对话轮数</h2>
        <div className="flex flex-wrap gap-2">
          {TURN_PRESETS.map(t => (
            <button
              key={t.value}
              type="button"
              onClick={() => setMaxTurns(t.value)}
              aria-pressed={maxTurns === t.value}
              className={`rounded-control border px-3 py-2 text-xs transition ${
                maxTurns === t.value ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:border-primary/40'
              }`}
            >
              <span className="font-medium">{t.label}</span>
              <span className="ml-1.5 text-muted-foreground">{t.hint}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={start}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-control bg-primary px-8 py-3 font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark"
        >
          {mode.startsWith('random') ? <Dices className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
          {mode === 'fixed' ? '开始指定场景演练' : '抽一个场景并开始'}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('random-blind');
            setLearnerId('student');
            setPersonaId('scenario-default');
            setMaxTurns(5);
          }}
          className="text-xs text-muted-foreground hover:text-primary"
        >
          恢复默认配置
        </button>
      </div>
    </div>
  );
}
