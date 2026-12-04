'use client';

import { useState } from 'react';
import { ChevronRight, X, Banknote, AlertTriangle, ShieldAlert } from 'lucide-react';
import { SCAM_CASES } from '@/data/scamCases';
import { SIGNALS } from '@/data/signals';
import type { SignalId } from '@/lib/types';

function signalLabel(id: SignalId): string {
  return SIGNALS.find(s => s.id === id)?.label ?? id;
}

export default function CasesClient() {
  const [openId, setOpenId] = useState<string | null>(null);
  const openCase = openId ? SCAM_CASES.find(c => c.id === openId) ?? null : null;

  return (
    <>
      <div className="grid gap-3">
        {SCAM_CASES.map(c => (
          <button
            key={c.id}
            onClick={() => setOpenId(c.id)}
            className="group text-left rounded-card border border-border bg-card p-4 hover:border-primary/40 hover:shadow-soft transition-all"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 space-y-1.5">
                <div className="font-semibold leading-snug tracking-tight group-hover:text-primary transition-colors">{c.title}</div>
                <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-danger">
                    <Banknote className="h-3 w-3" />
                    {c.amount}
                  </span>
                  <span className="text-border">·</span>
                  <span>{c.fraudCategory}</span>
                  <span className="text-border">·</span>
                  <span>{c.source.split('（')[0]}</span>
                </div>
                <div className="flex flex-wrap gap-1 pt-1">
                  {c.hitSignals.map(sid => (
                    <span
                      key={sid}
                      className="text-[10px] px-1.5 py-0.5 rounded-tag bg-muted text-muted-foreground"
                    >
                      {signalLabel(sid)}
                    </span>
                  ))}
                </div>
              </div>
              <div className="text-muted-foreground shrink-0 pt-1 transition-transform group-hover:translate-x-0.5">
                <ChevronRight className="h-4 w-4" />
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* 详情展开 */}
      {openCase && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-start justify-center p-4 overflow-y-auto"
          onClick={() => setOpenId(null)}
        >
          <div
            className="relative bg-card rounded-card border border-border shadow-float w-full max-w-2xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setOpenId(null)}
              className="absolute top-3 right-3 text-muted-foreground hover:text-foreground hover:bg-muted rounded-control p-1 transition-colors"
              aria-label="关闭"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="p-6 space-y-5">
              <header className="space-y-2 pr-8">
                <h2 className="text-lg font-semibold tracking-tight">{openCase.title}</h2>
                <div className="text-xs text-muted-foreground leading-5 flex flex-wrap items-center gap-2">
                  <span>{openCase.victim}</span>
                  <span className="text-border">|</span>
                  <span className="inline-flex items-center gap-1 text-danger">
                    <Banknote className="h-3 w-3" />
                    涉案 {openCase.amount}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">{openCase.fraudCategory} · {openCase.source}</div>
              </header>

              {/* 信号标签 */}
              <div>
                <div className="text-xs font-medium text-muted-foreground mb-1.5">命中风险信号</div>
                <div className="flex flex-wrap gap-1.5">
                  {openCase.hitSignals.map(sid => (
                    <span
                      key={sid}
                      className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-tag bg-danger-soft text-danger border border-danger/20"
                    >
                      <AlertTriangle className="h-3 w-3" />
                      {signalLabel(sid)}
                    </span>
                  ))}
                </div>
              </div>

              {/* 话术链 vs 行为链 */}
              <div>
                <div className="text-xs font-medium text-muted-foreground mb-2">对话还原：诈骗者 vs 受害者</div>
                <div className="space-y-2">
                  {openCase.scammerLines.map((line, i) => (
                    <div key={i} className="space-y-1">
                      <div className="rounded-r-control rounded-l-sm bg-muted p-2.5 text-sm text-foreground/85 leading-6">
                        <span className="text-xs text-muted-foreground mr-1">诈骗</span>{line}
                      </div>
                      <div className="rounded-l-control rounded-r-sm bg-primary-soft p-2.5 text-sm text-foreground/85 leading-6">
                        <span className="text-xs text-primary/70 mr-1">受害者</span>{openCase.victimMoves[i] ?? '（未记录）'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 结局 */}
              <div className="rounded-control border border-danger/30 bg-danger-soft/60 px-3.5 py-2.5 text-sm text-danger leading-6">
                <strong className="inline-flex items-center gap-1">
                  <ShieldAlert className="h-4 w-4" />
                  结局：
                </strong>
                {openCase.outcome}
              </div>

              {/* 防范建议 */}
              <div>
                <div className="text-xs font-medium text-muted-foreground mb-1.5">事后防范建议</div>
                <ul className="list-disc list-inside space-y-1 text-sm text-foreground/85 leading-6">
                  {openCase.lessons.map((l, i) => <li key={i}>{l}</li>)}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
