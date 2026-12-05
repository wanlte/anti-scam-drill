'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Plus, Trash2, Dices } from 'lucide-react';
import { DEFAULT_PERSONAS, COMMON_PERSONAS } from '@/data/personas';
import { loadCustomPersonas, saveCustomPersona, deleteCustomPersona } from '@/lib/personaStorage';
import type { Persona } from '@/lib/types';

type Tab = 'default' | 'common' | 'custom';

const TURN_PRESETS = [
  { value: 0, label: '跟随场景', hint: '场景有几轮就几轮' },
  { value: 3, label: '简短 3 轮', hint: '适合快速体验' },
  { value: 5, label: '标准 5 轮', hint: '推荐' },
  { value: 7, label: '深入 7 轮', hint: '骗子多步施压' },
  { value: 9, label: '极限 9 轮', hint: '长跑，最接近真实' },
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
    <div className="mx-auto max-w-3xl px-4 py-8">
      {/* 标题 */}
      <div className="text-center mb-6">
        <h1 className="text-2xl font-semibold tracking-tight mb-2">选择诈骗者画像</h1>
        <p className="text-sm text-muted-foreground leading-relaxed max-w-xl mx-auto">
          画像决定骗子的"人味"——姓名、语气、口头禅、背景故事。不同的画像，同一个骗局会给你完全不同的压迫感。
        </p>
      </div>

      {/* 快速随机开始 */}
      <div className="mb-4 flex justify-center">
        <button
          onClick={() => start()}
          className="inline-flex items-center gap-2 rounded-control bg-primary px-5 py-2.5 font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark"
        >
          <Dices className="h-4 w-4" />
          随机盲抽 · 默认画像
        </button>
      </div>

      {/* 轮数选择 */}
      <div className="mb-6 rounded-card border border-border bg-card p-4">
        <div className="mb-2 text-xs font-medium text-muted-foreground">对话轮数（骗子给你施压的步数）</div>
        <div className="flex flex-wrap gap-2">
          {TURN_PRESETS.map(t => {
            const active = turns === t.value;
            return (
              <button
                key={t.value}
                onClick={() => setTurns(t.value)}
                className={`inline-flex flex-col items-center gap-0.5 rounded-control border px-3 py-2 text-sm transition ${
                  active
                    ? 'border-primary bg-primary/5 text-primary font-medium'
                    : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
                }`}
              >
                <span>{t.label}</span>
                <span className="text-[11px] opacity-70">{t.hint}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 切换 */}
      <div className="mb-5 flex gap-2 justify-center">
        {([['default', '默认画像'], ['common', '常用画像'], ['custom', '自定义画像']] as [Tab, string][]).map(([id, label]) => (
          <button
            key={id}
            onClick={() => { setTab(id); setSelected(null); }}
            className={`rounded-full px-4 py-1.5 text-sm transition ${
              tab === id ? 'bg-primary text-primary-foreground' : 'border border-border bg-card text-muted-foreground hover:border-primary/40'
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
              className={`group flex flex-col rounded-card border p-4 text-left transition ${
                active ? 'border-primary ring-2 ring-primary/20 bg-primary/5' : 'border-border bg-card hover:border-primary/30'
              }`}
            >
              <div className="flex items-center gap-3 mb-2">
                <span className="text-3xl">{p.avatar}</span>
                <div>
                  <div className="font-semibold text-foreground">{p.name}</div>
                  <div className="text-xs text-muted-foreground">{p.age} · {p.tone}</div>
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
              <p className="text-xs text-muted-foreground leading-relaxed">{p.backstory}</p>
              {p.catchphrases.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {p.catchphrases.slice(0, 3).map(c => (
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

      {/* 底部操作 */}
      <div className="mt-8 flex justify-center">
        <button
          onClick={() => start(selected ?? undefined)}
          disabled={!selected}
          className="inline-flex items-center gap-2 rounded-control bg-primary px-6 py-3 font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark disabled:opacity-40 disabled:cursor-not-allowed"
        >
          用这个画像开始演练
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
