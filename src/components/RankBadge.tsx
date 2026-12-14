'use client';

import { useState, useEffect } from 'react';
import { loadRank, type RankState } from '@/lib/personaStorage';
import { computeRank } from '@/lib/score/rank';

// 反诈段位徽章（可玩性评分展示）。
// 累计演练与反转挑战的经验，青铜 → 王者。
// 两种形态：默认（完整卡片，首页/报告页用） + compact（导航栏用，一行显示）。
//
// 视觉：档案标签（rounded-tag + 1px 折痕线 + 等宽字），不是彩色游戏徽章。
// emoji 保留但降为辅助信息——它是"段位"的通俗标识，宋体段位名才是主体。
//
// Hydration 约束：RankState 默认 xp=0 作为 SSR 初始值，
// 首次客户端渲染也用相同初始值，useEffect 挂载后才从 localStorage 读真实值。
// 渲染路径不再出现 loadRank() 调用。

const SSR_FALLBACK: RankState = { xp: 0, drills: 0, reverseWins: 0 };

export function RankBadge({ compact = false }: { compact?: boolean }) {
  const [rankState, setRankState] = useState<RankState>(SSR_FALLBACK);

  useEffect(() => {
    setRankState(loadRank());
  }, []);

  const rank = computeRank(rankState);
  const pct = Math.round(rank.progress * 100);
  const remaining = rank.next === Infinity ? 0 : rank.next - Math.floor(rankState.xp);

  if (compact) {
    // 导航里不套边框：书脊上不该再挂一个小盒子。
    // 段位名用宋体当副题，经验值用等宽字当档案尾号。
    return (
      <span className="inline-flex items-center gap-1.5 leading-none">
        <span className="text-[9px] leading-none opacity-60">{rank.badge}</span>
        <span className="font-serif text-[11.5px] leading-none text-foreground">{rank.name}</span>
        <span className="h-2 w-px bg-border" aria-hidden />
        <span className="tabular font-mono text-[9.5px] leading-none text-neutral-500">
          {rankState.xp}
        </span>
      </span>
    );
  }

  return (
    <div className="inline-flex flex-col items-start gap-2 rounded-card border border-border bg-card px-4 py-3">
      <div className="flex w-full items-center gap-2.5">
        <span className="text-xl opacity-80">{rank.badge}</span>
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-baseline gap-2">
            <span className="type-eyebrow">反诈段位</span>
            <span className="font-serif text-[15px] font-semibold leading-none text-foreground">
              {rank.name}
            </span>
          </div>
          <div className="text-[11px] leading-snug text-muted-foreground">
            {rank.next === Infinity ? '已达最高段位' : `距离下一段位还差 ${remaining} 经验`}
          </div>
        </div>
        <span className="ml-auto tabular font-mono text-[11px] text-neutral-500">
          {rankState.xp} XP
        </span>
      </div>
      <div className="h-1 w-full min-w-[160px] overflow-hidden rounded-tag bg-muted">
        <div
          className="h-full bg-primary transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
