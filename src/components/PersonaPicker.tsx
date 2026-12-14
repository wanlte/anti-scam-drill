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
    <div className="mx-auto max-w-6xl px-4 pb-32 pt-10 md:pt-14">
      {/* 抬头 */}
      <header className="border-b border-border pb-7">
        <div className="type-eyebrow">演练配置</div>
        <h1 className="type-title mt-2.5">选择诈骗者画像</h1>
        <p className="type-lead mt-4 max-w-[58ch]">
          画像决定骗子的「人味」——姓名、语气、口头禅、背景故事。两步完成配置，场景依然随机。
        </p>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_18rem] lg:gap-14">
        <div className="min-w-0">
          {/* Step 1 · 轮数 */}
          <section>
            <div className="flex items-baseline gap-2.5 border-b border-border pb-2.5">
              <span className="tabular font-mono text-[10.5px] tracking-[0.14em] text-neutral-300">01</span>
              <h2 className="text-[15px]">对话轮数</h2>
              <span className="font-mono text-[10.5px] tracking-wide text-neutral-500">骗子给你施压的步数</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5" role="radiogroup" aria-label="对话轮数">
              {TURN_PRESETS.map(t => {
                const active = turns === t.value;
                return (
                  <button
                    key={t.value}
                    onClick={() => setTurns(t.value)}
                    role="radio"
                    aria-checked={active}
                    className={`flex h-14 flex-col items-center justify-center gap-0.5 rounded-control border px-2 transition-colors ${
                      active
                        ? 'border-primary bg-primary-soft text-foreground'
                        : 'border-border bg-card text-muted-foreground hover:border-neutral-300 hover:text-foreground'
                    }`}
                  >
                    <span className={`text-[13px] ${active ? 'font-medium' : ''}`}>{t.label}</span>
                    <span className="font-mono text-[10px] tracking-wide opacity-75">{t.hint}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2 · 画像 */}
          <section className="mt-9">
            <div className="flex items-baseline gap-2.5 border-b border-border pb-2.5">
              <span className="tabular font-mono text-[10.5px] tracking-[0.14em] text-neutral-300">02</span>
              <h2 className="text-[15px]">选择画像</h2>
              <span className="font-mono text-[10.5px] tracking-wide text-neutral-500">
                共 {library.length} 个可选
              </span>
            </div>

            {/* 分段控件：像档案的标签页，不做灰底胶囊 */}
            <div className="mt-3 flex gap-px overflow-hidden rounded-control border border-border bg-border">
              {TABS.map(([id, label]) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    onClick={() => { setTab(id); setSelected(null); }}
                    className={`h-10 flex-1 text-[13px] transition-colors ${
                      active
                        ? 'bg-primary-soft font-medium text-foreground'
                        : 'bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* 画像列表：一条一行，分隔线分列，不套卡片 */}
            <div className="mt-4 overflow-hidden rounded-card border border-border bg-card">
              {library.map(p => {
                const active = selected === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setSelected(p.id)}
                    className={`relative flex w-full items-start gap-3.5 border-b border-l-2 border-border px-4 py-3.5 text-left transition-colors last:border-b-0 ${
                      active
                        ? 'border-l-primary bg-primary-soft'
                        : 'border-l-transparent hover:bg-muted/60'
                    }`}
                  >
                    <span className="mt-0.5 w-7 shrink-0 text-center text-[1.35rem] leading-none">{p.avatar}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                        <span className={`text-[14px] ${active ? 'font-semibold' : 'font-medium'} text-foreground`}>
                          {p.name}
                        </span>
                        <span className="font-mono text-[10.5px] tracking-wide text-neutral-500">
                          {p.age} · {p.tone}
                        </span>
                        {p.custom && (
                          <span className="rounded-tag bg-muted px-1.5 py-px font-mono text-[10px] tracking-wide text-muted-foreground">
                            自定义
                          </span>
                        )}
                      </div>
                      <p className="mt-1 pr-6 text-[12.5px] leading-[1.8] text-muted-foreground line-clamp-2">
                        {p.backstory}
                      </p>
                      {p.catchphrases.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {p.catchphrases.slice(0, 1).map(c => (
                            <span
                              key={c}
                              className="rounded-tag bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground"
                            >
                              「{c}」
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                      {p.custom && (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={e => { e.stopPropagation(); setCustomList(deleteCustomPersona(p.id)); setSelected(null); }}
                          onKeyDown={e => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              e.stopPropagation();
                              setCustomList(deleteCustomPersona(p.id));
                              setSelected(null);
                            }
                          }}
                          className="flex h-8 w-8 items-center justify-center rounded-control text-neutral-500 transition-colors hover:bg-danger-soft hover:text-danger"
                          title="删除"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </span>
                      )}
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-tag border ${
                          active
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border text-transparent'
                        }`}
                        aria-hidden
                      >
                        <Check className="h-3 w-3" />
                      </span>
                    </div>
                  </button>
                );
              })}

              {/* 自定义：新建入口 */}
              {tab === 'custom' && (
                <button
                  onClick={() => setShowForm(v => !v)}
                  className="flex w-full items-center justify-center gap-1.5 border-t border-dashed border-border py-4 text-[13px] text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                >
                  <Plus className="h-4 w-4" />
                  新建自定义画像
                </button>
              )}
            </div>

            {/* 自定义表单 */}
            {showForm && (
              <div className="mt-4 rounded-card border border-border bg-card p-4">
                <div className="type-eyebrow">新建画像</div>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="化名（如 老周）" className="h-11 rounded-control border border-input bg-card px-3 text-[13px] focus:border-primary focus:outline-none" />
                  <input value={form.avatar} onChange={e => setForm({ ...form, avatar: e.target.value })} placeholder="头像 emoji（如 😎）" className="h-11 rounded-control border border-input bg-card px-3 text-[13px] focus:border-primary focus:outline-none" />
                  <input value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} placeholder="年龄（如 30 多岁）" className="h-11 rounded-control border border-input bg-card px-3 text-[13px] focus:border-primary focus:outline-none" />
                  <input value={form.tone} onChange={e => setForm({ ...form, tone: e.target.value })} placeholder="语气色彩（如 高冷专业）" className="h-11 rounded-control border border-input bg-card px-3 text-[13px] focus:border-primary focus:outline-none" />
                </div>
                <textarea value={form.backstory} onChange={e => setForm({ ...form, backstory: e.target.value })} rows={2} placeholder="背景故事（一句话，让角色更有人味）" className="mt-2.5 w-full rounded-control border border-input bg-card px-3 py-2.5 text-[13px] leading-[1.8] focus:border-primary focus:outline-none" />
                <div className="mt-3 flex justify-end gap-2">
                  <button onClick={() => setShowForm(false)} className="h-10 rounded-control border border-border px-3.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground">
                    取消
                  </button>
                  <button onClick={saveCustom} disabled={!form.name.trim()} className="h-10 rounded-control bg-primary px-4 text-[13px] font-medium text-primary-foreground transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-40">
                    保存
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* 右侧说明：桌面端常驻，讲清画像只影响什么 */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 border-t border-border pt-3">
            <div className="type-eyebrow">这一步影响什么</div>
            <dl className="mt-3 space-y-3">
              {[
                ['语气与口头禅', '决定骗子怎么说话，不决定他说什么。'],
                ['施压步数', '决定他在几轮内把话逼到转账那一步。'],
                ['场景', '仍然随机。画像不改变抽到的场景类型。'],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="font-mono text-[10.5px] tracking-wide text-neutral-500">{k}</dt>
                  <dd className="mt-0.5 text-[12.5px] leading-[1.8] text-muted-foreground">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>

      {/* 底部操作条 */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <div className="min-w-0 flex-1">
            {selectedPersona ? (
              <div className="flex items-center gap-2.5">
                <span className="text-lg leading-none">{selectedPersona.avatar}</span>
                <span className="truncate text-[13.5px] font-medium text-foreground">{selectedPersona.name}</span>
                <span className="shrink-0 font-mono text-[10.5px] tracking-wide text-neutral-500">
                  {selectedPersona.age} · {turnsLabel}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-mono text-[10.5px] tracking-wide text-neutral-500">
                  未选择画像 · {turnsLabel}
                </span>
                <button
                  onClick={() => start()}
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-foreground transition-colors hover:text-accent"
                >
                  <Dices className="h-3.5 w-3.5" />
                  直接随机盲抽
                </button>
              </div>
            )}
          </div>
          <button
            onClick={() => start(selected ?? undefined)}
            disabled={!selected}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-control bg-primary px-5 text-[14px] font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            开始演练
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
