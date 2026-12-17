'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { DEFAULT_PERSONAS, COMMON_PERSONAS } from '@/data/personas';
import { loadCustomPersonas, saveCustomPersona, deleteCustomPersona } from '@/lib/personaStorage';
import { useMountState } from '@/lib/hooks/useMountState';
import type { Persona } from '@/lib/types';
import { RANDOM_SENTINEL } from '@/lib/randomPick';
import { ProfileCard } from '@/components/profile/profile-card';
import { Button } from '@/components/ui/button';
import { Empty } from '@/components/ui/empty';
import { Field } from '@/components/ui/field';
import { IconButton } from '@/components/ui/icon-button';
import { Overlay } from '@/components/ui/overlay';
import { SegmentedControl } from '@/components/ui/segmented-control';

type Tab = 'default' | 'common' | 'custom';

const TABS = [
  { value: 'default', label: '默认' },
  { value: 'common', label: '常用' },
  { value: 'custom', label: '自定义' },
] as const;

export interface PersonaPickerProps {
  open: boolean;
  onClose: () => void;
  /** 当前选中的值：人物 id | 'scenario-default' | 'random' */
  value: string;
  onSelect: (personaId: string) => void;
  /** 传入场景默认画像名时展示「场景默认」选项 */
  defaultPersonaName?: string;
  /** 是否允许「开局随机抽定」 */
  allowRandom?: boolean;
}

/**
 * 人物画像抽屉（props 驱动，桌面右侧面板 / 手机全屏）。
 * 卡片统一用 ProfileCard，手机单列、桌面可读；本组件只存在于客户端，打开时才 portal。
 */
export function PersonaPicker({
  open,
  onClose,
  value,
  onSelect,
  defaultPersonaName,
  allowRandom = true,
}: PersonaPickerProps) {
  const [tab, setTab] = useState<Tab>('default');
  const [customList, setCustomList] = useMountState<Persona[]>(loadCustomPersonas, []);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', avatar: '😎', age: '', tone: '', backstory: '' });

  const library: Persona[] =
    tab === 'default'
      ? [...DEFAULT_PERSONAS]
      : tab === 'common'
        ? [...COMMON_PERSONAS]
        : customList;

  const choose = (id: string) => {
    onSelect(id);
    onClose();
  };

  const saveCustom = () => {
    if (!form.name.trim()) return;
    const persona: Persona = {
      id: `custom-${Date.now()}`,
      name: form.name.trim(),
      avatar: form.avatar.trim() || '😎',
      age: form.age.trim() || '未填写',
      tone: form.tone.trim() || '自然口语',
      catchphrases: [],
      backstory: form.backstory.trim() || '你自定义的诈骗者形象。',
      custom: true,
    };
    const next = saveCustomPersona(persona);
    setCustomList(next);
    setForm({ name: '', avatar: '😎', age: '', tone: '', backstory: '' });
    setShowForm(false);
    setTab('custom');
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="人物画像"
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

        {tab === 'default' && (defaultPersonaName || allowRandom) && (
          <div className="grid gap-3">
            {allowRandom && (
              <ProfileCard
                avatar="🎲"
                name="随机画像"
                role="开局抽定"
                meta="从全部人物画像中随机"
                story="点开始那一刻落定，对话中你才会见到对方的姓名与语气。"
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
            )}
            {defaultPersonaName && (
              <ProfileCard
                avatar="◎"
                name={`场景默认 · ${defaultPersonaName}`}
                role="跟随场景"
                meta="与当前场景的伪装身份一致"
                story="系统会按你抽到的场景自动匹配默认画像，不需要提前挑。"
                dense
                footer={
                  <Button
                    variant={value === 'scenario-default' ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => choose('scenario-default')}
                  >
                    {value === 'scenario-default' ? '已选' : '选这个'}
                  </Button>
                }
              />
            )}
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
              {showForm ? '收起表单' : '新建自定义画像'}
            </Button>
          </div>
        )}

        {tab === 'custom' && showForm && (
          <section className="night-card flex min-w-0 flex-col gap-3 p-4">
            <div className="type-eyebrow">新建画像</div>
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              <Field
                id="custom-persona-name"
                label="化名"
                value={form.name}
                onChange={v => setForm(f => ({ ...f, name: v }))}
                placeholder="如 老周"
                required
              />
              <Field
                id="custom-persona-avatar"
                label="头像 emoji"
                value={form.avatar}
                onChange={v => setForm(f => ({ ...f, avatar: v }))}
                placeholder="如 😎"
              />
              <Field
                id="custom-persona-age"
                label="年龄"
                value={form.age}
                onChange={v => setForm(f => ({ ...f, age: v }))}
                placeholder="如 30 多岁"
              />
              <Field
                id="custom-persona-tone"
                label="语气色彩"
                value={form.tone}
                onChange={v => setForm(f => ({ ...f, tone: v }))}
                placeholder="如 高冷专业"
              />
            </div>
            <Field
              id="custom-persona-backstory"
              label="背景故事"
              multiline
              value={form.backstory}
              onChange={v => setForm(f => ({ ...f, backstory: v }))}
              placeholder="一句话，让角色更有人味"
            />
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="text" size="sm" onClick={() => setShowForm(false)}>
                取消
              </Button>
              <Button size="sm" disabled={!form.name.trim()} onClick={saveCustom}>
                保存
              </Button>
            </div>
          </section>
        )}

        {tab === 'custom' && customList.length === 0 && !showForm ? (
          <Empty
            title="还没有自定义画像"
            description="写下化名、头像和语气，就能让对手多一层你自己的设定。"
            action={
              <Button
                size="sm"
                icon={<Plus className="h-4 w-4" aria-hidden />}
                onClick={() => setShowForm(true)}
              >
                新建画像
              </Button>
            }
          />
        ) : (
          <div className="grid min-w-0 gap-3">
            {library.map(p => (
              <ProfileCard
                key={p.id}
                avatar={p.avatar}
                name={p.name}
                role={p.custom ? '自定义' : undefined}
                meta={`${p.age} · ${p.tone}`}
                story={p.backstory}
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
                    {p.custom && (
                      <IconButton
                        label={`删除 ${p.name}`}
                        size="sm"
                        tone="danger"
                        onClick={() => {
                          setCustomList(deleteCustomPersona(p.id));
                          if (value === p.id) onSelect('scenario-default');
                        }}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </IconButton>
                    )}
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
