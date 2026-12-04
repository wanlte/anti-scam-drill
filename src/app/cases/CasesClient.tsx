'use client';

import { useState } from 'react';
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
            className="text-left rounded-xl border border-border bg-card p-4 hover:border-primary/40 hover:shadow-sm transition-all"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 space-y-1.5">
                <div className="font-semibold leading-snug">{c.title}</div>
                <div className="text-xs text-neutral-500 flex flex-wrap items-center gap-2">
                  <span>💸 {c.amount}</span>
                  <span>·</span>
                  <span>{c.fraudCategory}</span>
                  <span>·</span>
                  <span>{c.source.split('（')[0]}</span>
                </div>
                <div className="flex flex-wrap gap-1 pt-1">
                  {c.hitSignals.map(sid => (
                    <span
                      key={sid}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-600"
                    >
                      {signalLabel(sid)}
                    </span>
                  ))}
                </div>
              </div>
              <div className="text-xs text-neutral-400 shrink-0 pt-1">点击查看 →</div>
            </div>
          </button>
        ))}
      </div>

      {/* 详情展开 */}
      {openCase && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center p-4 overflow-y-auto">
          <div className="relative bg-card rounded-2xl border border-border shadow-xl w-full max-w-2xl my-8">
            <button
              onClick={() => setOpenId(null)}
              className="absolute top-3 right-4 text-neutral-400 hover:text-neutral-700 text-xl leading-none"
              aria-label="关闭"
            >
              ×
            </button>
            <div className="p-6 space-y-5">
              <header className="space-y-2">
                <h2 className="text-lg font-bold pr-6">{openCase.title}</h2>
                <div className="text-xs text-neutral-500 leading-5">
                  {openCase.victim} | 💸 涉案 {openCase.amount}
                </div>
                <div className="text-xs text-neutral-500">{openCase.fraudCategory} · {openCase.source}</div>
              </header>

              {/* 信号标签 */}
              <div>
                <div className="text-xs font-medium text-neutral-500 mb-1">命中风险信号</div>
                <div className="flex flex-wrap gap-1.5">
                  {openCase.hitSignals.map(sid => (
                    <span
                      key={sid}
                      className="text-xs px-2 py-0.5 rounded bg-danger/10 text-danger border border-danger/20"
                    >
                      {signalLabel(sid)}
                    </span>
                  ))}
                </div>
              </div>

              {/* 话术链 vs 行为链 */}
              <div>
                <div className="text-xs font-medium text-neutral-500 mb-2">对话还原：诈骗者 vs 受害者</div>
                <div className="space-y-2">
                  {openCase.scammerLines.map((line, i) => (
                    <div key={i} className="space-y-1">
                      <div className="rounded-r-xl rounded-l-sm bg-neutral-100 p-2.5 text-sm text-neutral-800 leading-6">
                        <span className="text-xs text-neutral-500 mr-1">诈骗</span>{line}
                      </div>
                      <div className="rounded-l-xl rounded-r-sm bg-primary/5 p-2.5 text-sm text-neutral-800 leading-6">
                        <span className="text-xs text-primary/70 mr-1">受害者</span>{openCase.victimMoves[i] ?? '（未记录）'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 结局 */}
              <div className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2.5 text-sm text-danger leading-6">
                <strong>结局：</strong>{openCase.outcome}
              </div>

              {/* 防范建议 */}
              <div>
                <div className="text-xs font-medium text-neutral-500 mb-1">事后防范建议</div>
                <ul className="list-disc list-inside space-y-1 text-sm text-neutral-800 leading-6">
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
