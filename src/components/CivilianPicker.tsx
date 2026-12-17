'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { CIVILIAN_PERSONAS } from '@/data/personas';
import { loadCustomCivilians, saveCustomCivilian, deleteCustomCivilian } from '@/lib/personaStorage';
import { useMountState } from '@/lib/hooks/useMountState';
import type { CivilianPersona } from '@/lib/types';
import { RANDOM_SENTINEL } from '@/lib/randomPick';
import { ProfileCard } from '@/components/profile/profile-card';
import { Button } from '@/components/ui/button';
import { Empty } from '@/components/ui/empty';
import { Field } from '@/components/ui/field';
import { IconButton } from '@/components/ui/icon-button';
import { Overlay } from '@/components/ui/overlay';
import { SegmentedControl } from '@/components/ui/segmented-control';

type Tab = 'builtin' | 'custom';

const TABS = [
  { value: 'builtin', label: '内置普通人' },
  { value: 'custom', label: '自定义' },
] as const;

export interface CivilianPickerProps {
  open: boolean;
  onClose: () => void;
  /** 当前选中值：普通人 id | 'random' */
  value: string;
  onSelect: (civilianId: string) => void;
}

function splitList(text: string): string[] {
  return text.split(/[\n,，、]+/).map(s => s.trim()).filter(Boolean);
}

/**
 * 反转场 AI 普通人画像抽屉：内置 4 位 + 随机 + 用户自定义。
 * 与 PersonaPicker（诈骗者）同构，字段换成 CivilianPersona 的 profile/personality/watchouts。
 * 自定义画像仅 UI/数据层生效（引擎与服务端 prompt 用内置 ReversePersona，id 未知时回退默认）。
 */
export function CivilianPicker({ open, onClose, value, onSelect }: CivilianPickerProps) {
  const [tab, setTab] = useState<Tab>('builtin');
  const [customList, setCustomList] = useMountState<CivilianPersona[]>(loadCustomCivilians, []);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '', avatar: '🧑', profile: '', personality: '', watchouts: '', catchphrases: '',
  });

  const choose = (id: string) => {
    onSelect(id);
    onClose();
  };

  const saveCustom = () => {
    if (!form.name.trim()) return;
    const persona: CivilianPersona = {
      id: `custom-civ-${Date.now()}`,
      name: form.name.trim(),
      avatar: form.avatar.trim() || '🧑',
      profile: form.profile.trim() || '普通人',
      personality: form.personality.trim() || '谨慎、会核实可疑请求。',
      watchouts: splitList(form.watchouts).slice(0, 4),
      catchphrases: splitList(form.catchphrases).slice(0, 5),
    };
    const next = saveCustomCivilian(persona);
    setCustomList(next);
    setForm({ name: '', avatar: '🧑', profile: '', personality: '', watchouts: '', catchphrases: '' });
    setShowForm(false);
    setTab('custom');
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="AI 普通人画像"
      footer={<Button variant="outline" size="sm" onClick={onClose}>完成</Button>}
    >
      <div className="flex min-w-0 flex-col gap-4">
        <SegmentedControl
          label="画像分组"
          items={TABS.map(t => ({ value: t.value, label: t.label }))}
          value={tab}
          onChange={v => setTab(v as Tab)}
          className="w-full"
        />

        {tab === 'builtin' && (
          <div className="grid gap-3">
            <ProfileCard
              avatar="🎲"
              name="随机普通人"
              role="开局抽定"
              meta="从全部普通人中随机"
              story="点开始那一刻从内置与自定义画像中抽定，身份与弱点不会提前固定。"
              dense
              footer={
                <Button
                  variant={value === RANDOM_SENTINEL ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => choose(RANDOM_SENTINEL)}
                >
                  {value === RANDOM_SENTINEL ? '已选' : '选这个'}
                </Button>
              }
            />
            {CIVILIAN_PERSONAS.map(p => (
              <ProfileCard
                key={p.id}
                avatar={p.avatar}
                name={p.name}
                role="内置"
                meta={p.profile}
                story={`${p.profile} ${p.personality}`}
                watchouts={p.watchouts}
                catchphrases={p.catchphrases}
                selected={value === p.id}
                dense
                footer={
                  <Button
                    variant={value === p.id ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => choose(p.id)}
                  >
                    {value === p.id ? '已选' : '选这个画像'}
                  </Button>
                }
              />
            ))}
          </div>
        )}

        {tab === 'custom' && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs text-[var(--moon-faint)]">共 {customList.length} 个</span>
            <Button
              variant="outline"
              size="sm"
              icon={<Plus className="h-4 w-4" aria-hidden />}
              onClick={() => setShowForm(v => !v)}
            >
              {showForm ? '收起表单' : '新建自定义普通人'}
            </Button>
          </div>
        )}

        {tab === 'custom' && showForm && (
          <section className="night-card flex min-w-0 flex-col gap-3 p-4">
            <div className="type-eyebrow">新建普通人</div>
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              <Field id="civ-name" label="称呼" value={form.name} onChange={v => setForm(f => ({ ...f, name: v }))} placeholder="如 小陈" required />
              <Field id="civ-avatar" label="头像 emoji" value={form.avatar} onChange={v => setForm(f => ({ ...f, avatar: v }))} placeholder="如 🧑" />
              <Field id="civ-profile" label="身份" value={form.profile} onChange={v => setForm(f => ({ ...f, profile: v }))} placeholder="如 大三学生" />
              <Field id="civ-personality" label="性格／防守习惯" value={form.personality} onChange={v => setForm(f => ({ ...f, personality: v }))} placeholder="如 谨慎，会先核实" />
            </div>
            <Field id="civ-watchouts" label="容易上当的弱点" multiline value={form.watchouts} onChange={v => setForm(f => ({ ...f, watchouts: v }))} placeholder="一行一个，如：对兼职返利心动" hint="用换行或逗号分隔，最多 4 条" />
            <Field id="civ-catchphrases" label="口头禅" multiline value={form.catchphrases} onChange={v => setForm(f => ({ ...f, catchphrases: v }))} placeholder="一行一个，如：我先查查" hint="用换行或逗号分隔，最多 5 条" />
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="text" size="sm" onClick={() => setShowForm(false)}>取消</Button>
              <Button size="sm" disabled={!form.name.trim()} onClick={saveCustom}>保存</Button>
            </div>
          </section>
        )}

        {tab === 'custom' && customList.length === 0 && !showForm ? (
          <Empty
            title="还没有自定义普通人"
            description="写下称呼、身份和防守习惯，就能让 AI 扮演你设定的对手。"
            action={
              <Button size="sm" icon={<Plus className="h-4 w-4" aria-hidden />} onClick={() => setShowForm(true)}>
                新建画像
              </Button>
            }
          />
        ) : (
          <div className="grid min-w-0 gap-3">
            {customList.map(p => (
              <ProfileCard
                key={p.id}
                avatar={p.avatar}
                name={p.name}
                role="自定义"
                meta={p.profile}
                story={`${p.profile} ${p.personality}`}
                watchouts={p.watchouts}
                catchphrases={p.catchphrases}
                selected={value === p.id}
                dense
                footer={
                  <>
                    <Button
                      variant={value === p.id ? 'primary' : 'outline'}
                      size="sm"
                      onClick={() => choose(p.id)}
                    >
                      {value === p.id ? '已选' : '选这个画像'}
                    </Button>
                    <IconButton
                      label={`删除 ${p.name}`}
                      size="sm"
                      tone="danger"
                      onClick={() => {
                        setCustomList(deleteCustomCivilian(p.id));
                        if (value === p.id) onSelect(RANDOM_SENTINEL);
                      }}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </IconButton>
                  </>
                }
              />
            ))}
          </div>
        )}
      </div>
    </Overlay>
  );
}
