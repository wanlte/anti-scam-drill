'use client';

import { useState, useEffect } from 'react';
import { loadRank } from '@/lib/personaStorage';
import { computeRank } from '@/lib/score/rank';

// 反诈段位徽章（可玩性评分展示）。
// 累计演练与反转挑战的经验，青铜 → 王者。
// 两种形态：默认（完整卡片，首页/报告页用） + compact（导航栏用，一行显示）。

export function RankBadge({ compact = false }: { compact?: boolean }) {
  const [rank, setRank] = useState(() => computeRank());

  useEffect(() => {
    setRank(computeRank(loadRank()));
  }, []);

  const pct = Math.round(rank.progress * 100);

  if (compact) {
    return (
      <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <span className="text-base leading-none">{rank.badge}</span>
        <span className="font-medium text-foreground">{rank.name}</span>
        <div className="h-1 w-12 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-start gap-1 rounded-card border border-border bg-card px-4 py-2.5">
      <div className="flex items-center gap-2">
        <span className="text-2xl">{rank.badge}</span>
        <div>
          <div className="text-sm font-semibold text-foreground">反诈段位 · {rank.name}</div>
          <div className="text-xs text-muted-foreground">
            {rank.next === Infinity ? '已达最高段位' : `距离下一段位还差 ${rank.next - Math.floor(loadRank().xp)} 经验`}
          </div>
        </div>
      </div>
      <div className="h-1.5 w-full min-w-[160px] bg-muted rounded-full overflow-hidden">
        <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
