'use client';

import { RotateCcw, History } from 'lucide-react';
import type { CivilianPersona } from '@/lib/types';

interface Props {
  civilian: CivilianPersona;
  mode: 'llm' | 'static';
  /** 顶栏副标题：案卷名或剧本名 */
  subtitle: string;
  historyCount: number;
  onOpenHistory: () => void;
  onReset: () => void;
}

export function ChatTopBar({ civilian, mode, subtitle, historyCount, onOpenHistory, onReset }: Props) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-card/95 px-4 backdrop-blur">
      <button
        type="button"
        onClick={onReset}
        title="结束并返回配置"
        className="flex h-8 w-8 items-center justify-center rounded-control text-muted-foreground transition hover:bg-muted hover:text-foreground"
      >
        <RotateCcw className="h-4 w-4" />
      </button>

      <span className="text-2xl leading-none">{civilian.avatar}</span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium">{civilian.name}</span>
          <span
            className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
              mode === 'llm'
                ? 'bg-primary/10 text-primary'
                : 'bg-neutral-100 text-neutral-500'
            }`}
          >
            {mode === 'llm' ? 'LLM' : '本地'}
          </span>
        </div>
        <div className="truncate text-[11px] text-muted-foreground">{subtitle}</div>
      </div>

      <button
        type="button"
        onClick={onOpenHistory}
        title="历史诱导记录"
        className="relative flex h-8 w-8 items-center justify-center rounded-control text-muted-foreground transition hover:bg-muted hover:text-foreground"
      >
        <History className="h-4 w-4" />
        {historyCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-medium text-primary-foreground">
            {historyCount > 99 ? '99+' : historyCount}
          </span>
        )}
      </button>
    </header>
  );
}
