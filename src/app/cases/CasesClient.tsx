'use client';

import { useMemo, useState } from 'react';
import { ChevronRight, X, ExternalLink, BookOpenCheck, Brain, LogOut } from 'lucide-react';
import { EVIDENCE_CASES, CASE_FAMILIES } from '@/data/cases';
import { SIGNAL_MAP } from '@/data/signals';
import type { SignalId } from '@/lib/types';

export default function CasesClient() {
  const [family, setFamily] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => EVIDENCE_CASES.filter(c => {
    const familyMatch = family === 'all' || c.analysis.family === family;
    const q = query.trim().toLowerCase();
    const text = `${c.caseTitle} ${c.fraudType} ${c.region} ${c.victimProfile} ${c.keyRedFlags.join(' ')}`.toLowerCase();
    return familyMatch && (!q || text.includes(q));
  }), [family, query]);

  const openCase = openId ? EVIDENCE_CASES.find(c => c.id === openId) ?? null : null;

  return (
    <>
      <div className="space-y-3">
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="搜索地区、人群、手法或破绽，例如：学生、屏幕共享、黄金"
          className="w-full rounded-control border border-input bg-card px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary"
        />
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setFamily('all')}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs transition ${family === 'all' ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card'}`}
          >
            全部 {EVIDENCE_CASES.length}
          </button>
          {CASE_FAMILIES.map(f => {
            const count = EVIDENCE_CASES.filter(c => c.analysis.family === f.id).length;
            return (
              <button
                key={f.id}
                onClick={() => setFamily(f.id)}
                className={`shrink-0 rounded-full border px-3 py-1 text-xs transition ${family === f.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:border-primary/40'}`}
              >
                {f.label} {count}
              </button>
            );
          })}
        </div>
        <div className="text-xs text-muted-foreground">当前显示 {filtered.length} 条不同案件，全部附公开来源与原文摘录。</div>
      </div>

      <div className="grid gap-3">
        {filtered.map(c => (
          <button
            key={c.id}
            onClick={() => setOpenId(c.id)}
            className="group text-left rounded-card border border-border bg-card p-4 hover:border-primary/40 hover:shadow-soft transition-all"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="rounded-tag bg-danger-soft px-1.5 py-0.5 text-danger">{c.analysis.familyLabel}</span>
                  <span>{c.publishedAt}</span>
                  <span>{c.region}</span>
                </div>
                <div className="font-semibold leading-snug tracking-tight group-hover:text-primary transition-colors">{c.caseTitle}</div>
                <div className="text-xs text-muted-foreground leading-5">{c.hook}</div>
                <div className="text-xs text-muted-foreground">
                  {c.sourceName} · {c.victimProfile}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 mt-1 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </div>
          </button>
        ))}
        {filtered.length === 0 && (
          <div className="rounded-card border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            没有匹配的案件，换个关键词或类型试试。
          </div>
        )}
      </div>

      {openCase && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-start justify-center p-4 overflow-y-auto"
          onClick={() => setOpenId(null)}
        >
          <div
            className="relative bg-card rounded-card border border-border shadow-float w-full max-w-3xl my-8"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setOpenId(null)}
              className="absolute top-3 right-3 z-10 text-muted-foreground hover:text-foreground hover:bg-muted rounded-control p-1 transition-colors"
              aria-label="关闭"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="p-6 space-y-5">
              <header className="space-y-2 pr-8">
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <span className="rounded-tag bg-danger-soft px-2 py-0.5 text-danger">{openCase.analysis.familyLabel}</span>
                  <span>{openCase.publishedAt}</span>
                  <span>{openCase.region}</span>
                </div>
                <h2 className="text-lg font-semibold tracking-tight">{openCase.caseTitle}</h2>
                <p className="text-sm text-muted-foreground leading-6">{openCase.victimProfile}</p>
                <a
                  href={openCase.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  {openCase.sourceName} · 查看通报原文 <ExternalLink className="h-3 w-3" />
                </a>
              </header>

              <section className="rounded-control border border-primary/20 bg-primary-soft/50 p-4">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold mb-2">
                  <Brain className="h-4 w-4 text-primary" /> 为什么这套话术会生效
                </h3>
                <p className="text-sm leading-6 text-foreground/85">{openCase.analysis.whyItWorks}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="text-xs text-muted-foreground">心理机制：</span>
                  {openCase.analysis.principles.map(p => (
                    <span key={p} className="rounded-full bg-card border border-primary/20 px-2 py-0.5 text-[11px] text-primary">{p}</span>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">需求入口：{openCase.analysis.needs}</p>
              </section>

              <section>
                <h3 className="flex items-center gap-1.5 text-sm font-semibold mb-3">
                  <BookOpenCheck className="h-4 w-4 text-primary" /> 五阶段话术链与退出点
                </h3>
                <div className="space-y-2">
                  {openCase.analysis.chain.map((stage, i) => (
                    <div key={stage.id} className="rounded-control border border-border p-3">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="text-xs font-semibold">
                          {i + 1}. {stage.label}
                        </div>
                        <div className="flex flex-wrap justify-end gap-1">
                          {stage.signals.map((sid: SignalId) => (
                            <span key={sid} className="rounded-tag bg-warning-soft px-1.5 py-0.5 text-[10px] text-warning">
                              {SIGNAL_MAP[sid]?.label ?? sid}
                            </span>
                          ))}
                        </div>
                      </div>
                      <p className="text-sm leading-6 text-foreground/80">{stage.tactic}</p>
                      <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-5 text-safe">
                        <LogOut className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                        <span><strong>退出点：</strong>{stage.exit}</span>
                      </p>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  以上五阶段为防御视角的行为结构归纳，不表示该案件在通报中逐字出现了每个阶段。
                </p>
              </section>

              <section className="grid sm:grid-cols-2 gap-3 text-sm">
                <div className="rounded-control bg-muted p-3">
                  <div className="text-xs font-medium text-muted-foreground mb-1">接触渠道</div>
                  <div className="leading-6">{openCase.channel}</div>
                </div>
                <div className="rounded-control bg-muted p-3">
                  <div className="text-xs font-medium text-muted-foreground mb-1">资金/利益路径</div>
                  <div className="leading-6">{openCase.moneyPath}</div>
                </div>
                <div className="rounded-control bg-muted p-3">
                  <div className="text-xs font-medium text-muted-foreground mb-1">信任手法</div>
                  <div className="leading-6">{openCase.trustTactic}</div>
                </div>
                <div className="rounded-control bg-muted p-3">
                  <div className="text-xs font-medium text-muted-foreground mb-1">施压方式</div>
                  <div className="leading-6">{openCase.pressureTactic}</div>
                </div>
              </section>

              <section>
                <h3 className="text-sm font-semibold mb-2">通报披露的可疑点</h3>
                <ul className="list-disc list-inside space-y-1 text-sm leading-6 text-foreground/85">
                  {openCase.keyRedFlags.map((flag, i) => <li key={i}>{flag}</li>)}
                </ul>
              </section>

              <section className="rounded-control border border-border p-4">
                <h3 className="text-xs font-medium text-muted-foreground mb-2">通报原文摘录（用于核对，非完整原文）</h3>
                <blockquote className="text-sm leading-6 text-foreground/75 border-l-2 border-primary/30 pl-3">
                  {openCase.evidenceQuote}
                </blockquote>
                <p className="mt-3 text-xs leading-5 text-muted-foreground">
                  官方提示：{openCase.officialTip}
                </p>
              </section>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
