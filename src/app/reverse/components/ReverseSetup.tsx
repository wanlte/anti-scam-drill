'use client';

import { useState } from 'react';
import { Play, UserRound } from 'lucide-react';
import { REVERSE_SCENARIOS, type ReverseScenario } from '@/data/reverseScenarios';
import { CIVILIAN_PERSONAS, getCivilianPersona } from '@/data/personas';
import { RANDOM_SENTINEL } from '@/lib/randomPick';
import type { CivilianPersona } from '@/lib/types';
import { RadarPersonaDraw } from '@/components/persona/RadarPersonaDraw';
import '@/components/persona/radar-persona.css';
import { CivilianPicker } from '@/components/CivilianPicker';
import { ProfileCard } from '@/components/profile/profile-card';
import { ScenarioProfileCard } from '@/components/profile/scenario-profile-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Disclosure } from '@/components/ui/disclosure';
import { NightCard } from '@/components/ui/night-card';
import { RadioCards } from '@/components/ui/radio-cards';

interface Props {
  selectedScenarioId: string | null;
  onSelectScenario: (id: string | null) => void;
  civilianId: string;
  onSelectCivilian: (id: string) => void;
  /** 雷达已抽取的普通人画像 id；开战时直接用它，不再二次随机 */
  drawnCivilianId: string | null;
  onDrawnCivilian: (id: string | null) => void;
  /** 用户自定义普通人画像（来自 localStorage） */
  customCivilians: CivilianPersona[];
  caseMode: 'random' | 'match-scenario';
  onCaseModeChange: (mode: 'random' | 'match-scenario') => void;
  onStart: () => void;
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

export function ReverseSetup({
  selectedScenarioId,
  onSelectScenario,
  civilianId,
  onSelectCivilian,
  drawnCivilianId,
  onDrawnCivilian,
  customCivilians,
  caseMode,
  onCaseModeChange,
  onStart,
}: Props) {
  const [civilianPickerOpen, setCivilianPickerOpen] = useState(false);
  const selected: ReverseScenario | null = selectedScenarioId
    ? REVERSE_SCENARIOS.find(s => s.id === selectedScenarioId) ?? null
    : null;
  const civilian = getCivilianPersona(civilianId, customCivilians);
  const isRandomCivilian = civilianId === RANDOM_SENTINEL;
  const allCivilians = [...CIVILIAN_PERSONAS, ...customCivilians];
  const radarCandidates = allCivilians.map(p => ({ id: p.id, avatar: p.avatar, name: p.name }));

  function changeScenario(value: string) {
    if (!value) {
      onSelectScenario(null);
      if (caseMode === 'match-scenario') onCaseModeChange('random');
      return;
    }
    onSelectScenario(value);
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 md:py-10">
      <div className="reveal">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="danger">攻方立场</Badge>
          <Badge tone="safe">无需 API</Badge>
          <span className="type-meta text-[var(--moon-faint)]">12 轮 · 你当诈骗者</span>
        </div>
        <h1 className="type-h2 mt-3">这一次，换你去骗人。</h1>
        <p className="type-body mt-2 text-[var(--moon-dim)]">
          还原「接触 → 信任 → 施压 → 索要」的话术链，AI 扮演有防守意识的普通人。
        </p>
        <Disclosure
          className="mt-3 max-w-2xl"
          items={[
            {
              id: 'reverse-rules',
              title: '胜负判定规则',
              content:
                '普通人三次要求核实、两次直接终止，或警惕值达到 10，你即失败；顺利推进多个话术阶段并触及资产层，才算演练成功。',
            },
          ]}
        />
      </div>

      <div className="mt-6 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6">
        <div className="reveal flex min-w-0 flex-col gap-4">
          <NightCard pad={24}>
            <SectionHead
              index="01"
              title="选择诱导剧本"
              value={selected ? selected.title : '自由模式'}
            />
            <RadioCards
              name="reverse-scenario"
              label="诱导剧本"
              value={selectedScenarioId ?? ''}
              onChange={changeScenario}
              options={[
                {
                  value: '',
                  label: '🃏 自由模式',
                  description: '不指定剧本，自由发挥',
                },
                ...REVERSE_SCENARIOS.map(s => ({
                  value: s.id,
                  label: `${s.emoji} ${s.title}`,
                  description: s.description,
                })),
              ]}
              className="mt-4 max-h-80 overflow-y-auto pr-1 sm:grid-cols-2"
            />

            {selected && (
              <ScenarioProfileCard
                className="mt-3"
                eyebrow="剧本画像"
                title={`${selected.emoji} ${selected.title}`}
                badge={`难度 ${selected.difficulty}/3`}
                summary={selected.description}
                danger
                facts={[
                  { label: '诱导目标', value: selected.goal },
                  { label: '让对方做', value: <span className="text-[var(--danger)]">{selected.target}</span> },
                  { label: '推荐手法', value: selected.tactics.join(' · ') },
                ]}
                footer={
                  <Disclosure
                    items={[
                      {
                        id: 'reverse-opening',
                        title: '看剧本开场白',
                        content: <span className="break-words">{selected.opening}</span>,
                      },
                    ]}
                  />
                }
              />
            )}

            <div className="mt-4 min-w-0 border-t border-[var(--night-line)] pt-3">
              <span className="type-eyebrow">案卷目标</span>
              <RadioCards
                name="case-mode"
                label="案卷目标"
                value={caseMode}
                onChange={v => onCaseModeChange(v as 'random' | 'match-scenario')}
                columns={2}
                options={[
                  { value: 'random', label: '随机真实案卷' },
                  {
                    value: 'match-scenario',
                    label: '匹配所选剧本',
                    disabled: !selected,
                  },
                ]}
                className="mt-2"
              />
            </div>
          </NightCard>

          <NightCard pad={24}>
            <SectionHead
              index="02"
              title="选择 AI 普通人"
              value={isRandomCivilian ? '随机 · 开局抽定' : civilian.name}
            />
            <RadioCards
              name="reverse-civilian"
              label="AI 普通人"
              value={isRandomCivilian ? RANDOM_SENTINEL : (customCivilians.some(p => p.id === civilianId) ? '' : civilianId)}
              onChange={(id) => {
                if (id === '') { setCivilianPickerOpen(true); return; }
                onDrawnCivilian(null);
                onSelectCivilian(id);
              }}
              options={[
                {
                  value: RANDOM_SENTINEL,
                  label: '🎲 随机普通人',
                  description: '用雷达从全部普通人中抽取',
                },
                ...CIVILIAN_PERSONAS.map(p => ({
                  value: p.id,
                  label: `${p.avatar} ${p.name}`,
                  description: `弱点：${p.watchouts[0] ?? p.profile}`,
                })),
                ...customCivilians.map(p => ({
                  value: p.id,
                  label: `${p.avatar} ${p.name}`,
                  description: `自定义 · ${p.profile}`,
                })),
                {
                  value: '',
                  label: '✍️ 自定义画像',
                  description: '新建或选择你自己的普通人',
                },
              ]}
              className="mt-4 sm:grid-cols-2"
            />

            {isRandomCivilian ? (
              <div className="mt-4">
                <RadarPersonaDraw
                  candidates={radarCandidates}
                  tone="danger"
                  label="普通人画像"
                  drawnId={drawnCivilianId}
                  onDrawn={onDrawnCivilian}
                />
              </div>
            ) : (
              <ProfileCard
                className="mt-3"
                dense
                avatar={civilian.avatar}
                name={civilian.name}
                role={customCivilians.some(p => p.id === civilianId) ? '自定义' : 'AI 普通人'}
                story={`${civilian.profile} ${civilian.personality}`}
                watchouts={civilian.watchouts}
                catchphrases={civilian.catchphrases}
                footer={
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<UserRound className="h-4 w-4" aria-hidden />}
                    onClick={() => setCivilianPickerOpen(true)}
                  >
                    更换画像
                  </Button>
                }
              />
            )}
          </NightCard>
        </div>

        <aside className="reveal lg:sticky lg:top-20 lg:self-start">
          <NightCard pad={16}>
            <div className="type-eyebrow">开战设定</div>
            <dl className="mt-2 divide-y divide-[var(--night-line)]">
              <div className="flex items-baseline justify-between gap-3 py-2">
                <dt className="shrink-0 text-xs text-[var(--moon-dim)]">剧本</dt>
                <dd className="min-w-0 truncate text-right text-sm">
                  {selected ? selected.title : '自由模式'}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 py-2">
                <dt className="shrink-0 text-xs text-[var(--moon-dim)]">对手</dt>
                <dd className="min-w-0 truncate text-right text-sm">
                  {isRandomCivilian
                    ? (drawnCivilianId
                        ? `🎯 ${allCivilians.find(p => p.id === drawnCivilianId)?.name ?? '已抽定'}`
                        : '随机 · 待抽取')
                    : civilian.name}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 py-2">
                <dt className="shrink-0 text-xs text-[var(--moon-dim)]">轮数上限</dt>
                <dd className="tabular min-w-0 truncate text-right text-sm">12 轮</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 py-2">
                <dt className="shrink-0 text-xs text-[var(--moon-dim)]">失败条件</dt>
                <dd className="min-w-0 truncate text-right text-sm text-[var(--danger)]">警惕值 ≥ 10</dd>
              </div>
            </dl>

            <div className="mt-3 flex flex-col gap-2">
              <Button
                size="lg"
                className="w-full"
                icon={<Play className="h-4 w-4" aria-hidden />}
                onClick={onStart}
              >
                开始挑战
              </Button>
            </div>
            <p className="mt-3 border-t border-[var(--night-line)] pt-3 font-mono text-xs leading-relaxed tracking-wide text-[var(--moon-faint)]">
              无需 API 也可对练
              <br />
              每局结束自动存本地
            </p>
          </NightCard>
        </aside>
      </div>

      <CivilianPicker
        open={civilianPickerOpen}
        onClose={() => setCivilianPickerOpen(false)}
        value={civilianId}
        onSelect={(id) => {
          onDrawnCivilian(null);
          onSelectCivilian(id);
        }}
      />
    </div>
  );
}
