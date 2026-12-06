'use client';

import { X } from 'lucide-react';
import { REVERSE_SCENARIOS } from '@/data/reverseScenarios';
import type { ReverseHistoryRecord } from '@/lib/reverseStorage';

interface Props {
  open: boolean;
  onClose: () => void;
  history: ReverseHistoryRecord[];
}

export function ReverseHistoryDrawer({ open, onClose, history }: Props) {
  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/30" onClick={onClose} />
      <aside className="fixed right-0 top-0 z-50 flex h-full w-[min(420px,92vw)] flex-col border-l border-border bg-card shadow-float">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
          <div className="text-sm font-medium">历史诱导记录</div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-control text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          {history.length === 0 && (
            <div className="py-12 text-center text-sm text-muted-foreground">
              还没有历史记录，完成一局后自动保存在本地。
            </div>
          )}
          {history.map(h => {
            const scenario = h.scenarioId ? REVERSE_SCENARIOS.find(s => s.id === h.scenarioId) : null;
            const won = h.session.outcome === 'won';
            return (
              <details key={h.id} className="rounded-card border border-border bg-card text-sm">
                <summary className="cursor-pointer list-none px-3 py-2.5 hover:bg-muted/40">
                  <div className="flex items-center gap-2">
                    <span className={`h-1.5 w-1.5 rounded-full ${won ? 'bg-primary' : 'bg-danger'}`} />
                    <span className={won ? 'text-primary font-medium' : 'text-danger font-medium'}>
                      {won ? '诱导成功' : '被识破'}
                    </span>
                    <span className="ml-auto text-[11px] text-muted-foreground">
                      {new Date(h.settledAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {scenario ? `${scenario.emoji} ${scenario.title}` : '自由模式'} · {h.turns.length} 轮
                  </div>
                </summary>
                <div className="space-y-2 border-t border-border px-3 py-2.5">
                  {h.turns.map((t, i) => (
                    <div key={i} className="space-y-1 text-xs">
                      <div className="text-foreground/80">
                        <span className="text-muted-foreground">你：</span>{t.userText}
                      </div>
                      <div className="text-muted-foreground">
                        <span>对方：</span>{t.aiResponse}
                      </div>
                    </div>
                  ))}
                </div>
              </details>
            );
          })}
        </div>
      </aside>
    </>
  );
}
