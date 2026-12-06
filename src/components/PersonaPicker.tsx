'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Plus, Trash2, Dices, Check } from 'lucide-react';
import { DEFAULT_PERSONAS, COMMON_PERSONAS } from '@/data/personas';
import { loadCustomPersonas, saveCustomPersona, deleteCustomPersona } from '@/lib/personaStorage';
import type { Persona } from '@/lib/types';

type Tab = 'default' | 'common' | 'custom';

const TURN_PRESETS = [
  { value: 0, label: '跟随场景', hint: '场景几轮就几轮' },
  { value: 3, label: '简短 3 轮', hint: '快速体验' },
  { value: 5, label: '标准 5 轮', hint: '推荐' },
  { value: 7, label: '深入 7 轮', hint: '多步施压' },
  { value: 9, label: '极限 9 轮', hint: '最接近真实' },
];

const TABS: [Tab, string][] = [
  ['default', '默认画像'],
  ['common', '常用画像'],
  ['custom', '自定义画像'],
];

export function PersonaPicker() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('default');
  const [selected, setSelected] = useState<string | null>(null);
  const [turns, setTurns] = useState(0); // 0 = 跟随场景
  const [customList, setCustomList] = useState<Persona[]>(() => loadCustomPersonas());
  const [showForm, setShowForm] = useState(false);

  // 自定义表单字段
  const [form, setForm] = useState({ name: '', avatar: '😎', age: '', tone: '', backstory: '' });

  const library: Persona[] = tab === 'default' ? [...DEFAULT_PERSONAS] : tab === 'common' ? [...COMMON_PERSONAS] : customList;
  const allPersonas = [...DEFAULT_PERSONAS, ...COMMON_PERSONAS, ...customList];
  const selectedPersona = selected ? allPersonas.find(p => p.id === selected) ?? null : null;
  const turnsLabel = TURN_PRESETS.find(t => t.value === turns)?.label ?? '跟随场景';

  const start = (personaId?: string) => {
    const params = new URLSearchParams();
    if (personaId) params.set('persona', personaId);
    if (turns > 0) params.set('turns', String(turns));
    const q = params.toString();
    router.push(`/train${q ? '?' + q : ''}`);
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
    setSelected(persona.id);
    setTab('custom');
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 pb-28">
      {/* 标题 */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight mb-2">选择诈骗者画像</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          画像决定骗子的"人味"——姓名、语气、口头禅、背景故事。两步完成配置，开始演练。
        </p>
      </div>

      {/* Step 1 · 轮数 */}
      <section className="mb-8">
        <div className="flex items-baseline gap-2 mb-3">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-medium text-primary-foreground">1</span>
          <h2 className="text-sm font-medium">对话轮数</h2>
          <span className="text-xs text-muted-foreground">骗子给你施压的步数</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {TURN_PRESETS.map(t => {
            const active = turns === t.value;
            return (
              <button
                key={t.value}
                onClick={() => setTurns(t.value)}
                className={`flex flex-col items-center gap-0.5 rounded-control border px-2 py-2.5 transition ${
                  active
                    ? 'border-primary bg-primary/5 text-primary font-medium'
                    : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
                }`}
              >
                <span className="text-sm">{t.label}</span>
                <span className="text-[11px] opacity-70">{t.hint}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 2 · 画像 */}
      <section>
        <div className="flex items-baseline gap-2 mb-3">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-medium text-primary-foreground">2</span>
          <h2 className="text-sm font-medium">选择画像</h2>
        </div>

        {/* segmented control */}
        <div className="mb-4 inline-flex rounded-control bg-muted p-0.5">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              onClick={() => { setTab(id); setSelected(null); }}
              className={`rounded-tag px-4 py-1.5 text-sm transition ${
                tab === id ? 'bg-card text-foreground shadow-soft font-medium' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* 画像列表 */}
        <div className="grid sm:grid-cols-2 gap-3">
          {library.map(p => {
            const active = selected === p.id;
            return (
              <button
                key={p.id}
                onClick={() => setSelected(p.id)}
                className={`relative flex flex-col rounded-card border p-4 text-left transition ${
                  active ? 'border-primary ring-2 ring-primary/20 bg-primary/5' : 'border-border bg-card hover:border-primary/30'
                }`}
              >
                {active && (
                  <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="h-3 w-3" />
                  </span>
                )}
                <div className="flex items-center gap-3 mb-2 pr-6">
                  <span className="text-3xl leading-none">{p.avatar}</span>
                  <div className="min-w-0">
                    <div className="font-semibold text-foreground truncate">{p.name}</div>
                    <div className="text-xs text-muted-foreground truncate">{p.age} · {p.tone}</div>
                  </div>
                  {p.custom && (
                    <span
                      role="button"
                      onClick={e => { e.stopPropagation(); setCustomList(deleteCustomPersona(p.id)); setSelected(null); }}
                      className="ml-auto text-neutral-400 hover:text-danger transition"
                      title="删除"
                    >
                      <Trash2 className="h-4 w-4" />
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{p.backstory}</p>
                {p.catchphrases.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {p.catchphrases.slice(0, 1).map(c => (
                      <span key={c} className="rounded-tag bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">「{c}」</span>
                    ))}
                  </div>
                )}
              </button>
            );
          })}

          {/* 自定义：新建入口 */}
          {tab === 'custom' && (
            <button
              onClick={() => setShowForm(v => !v)}
              className="flex min-h-[96px] flex-col items-center justify-center gap-1 rounded-card border border-dashed border-border text-muted-foreground hover:border-primary/40 hover:text-primary transition"
            >
              <Plus className="h-5 w-5" />
              <span className="text-sm">新建自定义画像</span>
            </button>
          )}
        </div>

        {/* 自定义表单 */}
        {showForm && (
          <div className="mt-4 rounded-card border border-border bg-card p-4 space-y-3">
            <div className="text-sm font-medium">新建画像</div>
            <div className="grid grid-cols-2 gap-3">
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="化名（如 老周）" className="rounded-control border border-input bg-card px-3 py-2 text-sm" />
              <input value={form.avatar} onChange={e => setForm({ ...form, avatar: e.target.value })} placeholder="头像 emoji（如 😎）" className="rounded-control border border-input bg-card px-3 py-2 text-sm" />
              <input value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} placeholder="年龄（如 30 多岁）" className="rounded-control border border-input bg-card px-3 py-2 text-sm" />
              <input value={form.tone} onChange={e => setForm({ ...form, tone: e.target.value })} placeholder="语气色彩（如 高冷专业）" className="rounded-control border border-input bg-card px-3 py-2 text-sm" />
            </div>
            <textarea value={form.backstory} onChange={e => setForm({ ...form, backstory: e.target.value })} rows={2} placeholder="背景故事（一句话，让角色更有人味）" className="w-full rounded-control border border-input bg-card px-3 py-2 text-sm" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowForm(false)} className="rounded-control border border-border px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground">取消</button>
              <button onClick={saveCustom} disabled={!form.name.trim()} className="rounded-control bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground disabled:opacity-40">保存</button>
            </div>
          </div>
        )}
      </section>

      {/* Sticky 底部操作条 */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur shadow-soft">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1 text-sm">
            {selectedPersona ? (
              <div className="flex items-center gap-2 truncate">
                <span className="text-lg">{selectedPersona.avatar}</span>
                <span className="font-medium truncate">{selectedPersona.name}</span>
                <span className="shrink-0 text-muted-foreground">· {turnsLabel}</span>
              </div>
            ) : (
              <div className="text-muted-foreground truncate">
                未选择画像 · {turnsLabel}
                <button onClick={() => start()} className="ml-2 inline-flex items-center gap-1 text-primary hover:underline underline-offset-2">
                  <Dices className="h-3.5 w-3.5" />
                  随机盲抽
                </button>
              </div>
            )}
          </div>
          <button
            onClick={() => start(selected ?? undefined)}
            disabled={!selected}
            className="inline-flex shrink-0 items-center gap-2 rounded-control bg-primary px-5 py-2.5 font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
          >
            开始演练
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
