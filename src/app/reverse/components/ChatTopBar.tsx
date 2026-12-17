'use client';

import { RotateCcw, History, UserRound } from 'lucide-react';
import type { CivilianPersona } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { IconButton } from '@/components/ui/icon-button';

interface Props {
  civilian: CivilianPersona;
  mode: 'llm' | 'static';
  /** 顶栏副标题：案卷名或剧本名 */
  subtitle: string;
  historyCount: number;
  onOpenHistory: () => void;
  onOpenProfile: () => void;
  onReset: () => void;
}

export function ChatTopBar({
  civilian,
  mode,
  subtitle,
  historyCount,
  onOpenHistory,
  onOpenProfile,
  onReset,
}: Props) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-[var(--night-line)] bg-[var(--night-1)] px-3 sm:gap-3 sm:px-4">
      <IconButton label="结束并返回配置" onClick={onReset} size="sm">
        <RotateCcw className="h-4 w-4" aria-hidden />
      </IconButton>

      <span className="shrink-0 text-xl leading-none" aria-hidden>{civilian.avatar}</span>

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium text-[var(--moon)]">{civilian.name}</span>
          <Badge tone={mode === 'llm' ? 'gold' : 'neutral'} dot>
            {mode === 'llm' ? 'LLM' : '本地'}
          </Badge>
        </div>
        <div className="truncate font-mono text-xs tracking-wide text-[var(--moon-faint)]">
          {subtitle}
        </div>
      </div>

      <IconButton label="查看人物与场景画像" onClick={onOpenProfile} size="sm">
        <UserRound className="h-4 w-4" aria-hidden />
      </IconButton>

      <IconButton label="历史诱导记录" onClick={onOpenHistory} size="sm" className="relative">
        <History className="h-4 w-4" aria-hidden />
        {historyCount > 0 && (
          <span className="tabular absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-[var(--radius)] bg-[var(--gold)] px-1 text-[10px] font-medium text-[var(--night-0)]">
            {historyCount > 99 ? '99+' : historyCount}
          </span>
        )}
      </IconButton>
    </header>
  );
}
