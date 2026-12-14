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

// 辅助信息条：它是"我在哪一局"的标注，不是主体。
// 所以去掉毛玻璃与胶囊高亮，改成实色纸底 + 一条折痕线；
// 运行模式的标记用底部朱砂下划线（像目录里被翻到的那一条），不用带底色的小胶囊。
export function ChatTopBar({ civilian, mode, subtitle, historyCount, onOpenHistory, onReset }: Props) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-card px-4">
      <button
        type="button"
        onClick={onReset}
        title="结束并返回配置"
        className="flex h-9 w-9 items-center justify-center rounded-control text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <RotateCcw className="h-4 w-4" />
      </button>

      <span className="text-xl leading-none">{civilian.avatar}</span>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2.5">
          <span className="truncate text-[13.5px] font-medium">{civilian.name}</span>
          <span className="relative shrink-0 pb-0.5 font-mono text-[10px] tracking-[0.14em] text-foreground">
            {mode === 'llm' ? 'LLM' : '本地'}
            <span aria-hidden className="absolute inset-x-0 -bottom-px h-[2px] bg-accent" />
          </span>
        </div>
        <div className="truncate font-mono text-[10.5px] tracking-wide text-neutral-500">
          {subtitle}
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenHistory}
        title="历史诱导记录"
        className="relative flex h-9 w-9 items-center justify-center rounded-control text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <History className="h-4 w-4" />
        {historyCount > 0 && (
          <span className="tabular absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-tag bg-accent px-1 text-[9px] font-medium text-accent-foreground">
            {historyCount > 99 ? '99+' : historyCount}
          </span>
        )}
      </button>
    </header>
  );
}
