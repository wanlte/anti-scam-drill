'use client';

import { X } from 'lucide-react';
import { REVERSE_SCENARIOS } from '@/data/reverseScenarios';
import type { ReverseHistoryRecord } from '@/lib/reverseStorage';

interface Props {
  open: boolean;
  onClose: () => void;
  history: ReverseHistoryRecord[];
}

// 抽屉是浮动层，允许保留投影（卷宗摊在桌面上，这一叠是额外抽出来的）。
// 内部条目改成"档案条目"：靠分隔线与左侧细竖线分层，不逐条套卡片。
export function ReverseHistoryDrawer({ open, onClose, history }: Props) {
  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-foreground/25" onClick={onClose} />
      <aside className="fixed right-0 top-0 z-50 flex h-full w-[min(420px,92vw)] flex-col border-l border-border bg-card shadow-float">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
          <div className="flex items-baseline gap-2.5">
            <span className="type-eyebrow">历史</span>
            <span className="text-[13.5px] font-medium">诱导记录</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="flex h-9 w-9 items-center justify-center rounded-control text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {history.length === 0 && (
            <div className="px-6 py-16 text-center">
              <p className="text-[13px] text-muted-foreground">还没有历史记录</p>
              <p className="mt-1.5 font-mono text-[10.5px] leading-relaxed tracking-wide text-neutral-500">
                完成一局后自动保存在本地
              </p>
            </div>
          )}

          {history.map(h => {
            const scenario = h.scenarioId ? REVERSE_SCENARIOS.find(s => s.id === h.scenarioId) : null;
            const won = h.session.outcome === 'won';
            return (
              <details key={h.id} className="group border-b border-border last:border-b-0">
                <summary className="flex cursor-pointer list-none items-center gap-3 border-l-2 border-l-transparent px-4 py-3 transition-colors hover:border-l-accent hover:bg-muted/50">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${won ? 'bg-danger' : 'bg-safe'}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className={`text-[12.5px] ${won ? 'text-danger' : 'text-safe'}`}>
                        {won ? '诱导成功' : '被识破'}
                      </span>
                      <span className="truncate text-[12.5px] text-muted-foreground">
                        {scenario ? `${scenario.emoji} ${scenario.title}` : '自由模式'}
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] tracking-wide text-neutral-500">
                      <span className="tabular">{h.turns.length} 轮</span>
                      <span className="mx-1.5">·</span>
                      {new Date(h.settledAt).toLocaleString()}
                    </div>
                  </div>
                </summary>
                <div className="bg-muted/40 px-4 py-3">
                  <div className="space-y-2.5">
                    {h.turns.map((t, i) => (
                      <div key={i} className="space-y-1 text-[11.5px] leading-[1.75]">
                        <div className="flex gap-1.5">
                          <span className="shrink-0 font-mono text-[10px] text-danger/70">你</span>
                          <span className="text-foreground/85">{t.userText}</span>
                        </div>
                        <div className="flex gap-1.5">
                          <span className="shrink-0 font-mono text-[10px] text-neutral-500">对方</span>
                          <span className="text-muted-foreground">{t.aiResponse}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </details>
            );
          })}
        </div>
      </aside>
    </>
  );
}
