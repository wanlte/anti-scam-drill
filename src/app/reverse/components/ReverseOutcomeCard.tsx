'use client';

import { ExternalLink, RotateCcw } from 'lucide-react';
import type { ReverseSession } from '@/lib/engine/reverse';
import type { Achievement } from '@/lib/gamification/achievement';
import type { ReverseStatistics } from '@/lib/gamification/statistics';

interface BriefLike {
  analysis: {
    familyLabel: string;
    chain: { id: string; label: string; exit?: string }[];
  };
  record?: { caseTitle: string; url: string } | null;
}

interface Props {
  session: ReverseSession;
  brief: BriefLike | null;
  onRestart: () => void;
  newAchievements?: Achievement[];
  statistics?: ReverseStatistics;
}

// 结论页：不再用彩色徽章宣告胜负。
// 胜负在这里是"盖章"——一枚朱砂印章 + 一句宋体大字，其余说明退到下面当附注。
// 原因是：这一屏真正要传递的不是"你赢了"，而是"现实中的退出点在哪"。
export function ReverseOutcomeCard({ session, brief, onRestart, newAchievements, statistics }: Props) {
  const won = session.outcome === 'won';
  const exitPoint = brief?.analysis.chain.find(s => s.id === 'request')?.exit;

  return (
    <div className="reveal overflow-hidden rounded-night border border-border bg-card">
      {/* 结论区：印章 + 宋体大字 */}
      <div className="border-b border-border p-6 md:p-7">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="stamp">{won ? '诱导完成' : '被识破'}</span>
          <span className="font-mono text-xs tracking-wide text-[var(--moon-faint)]">
            {won ? '链路演练完成 · 普通人未通过核实' : '防御成功 · 话术链被打断'}
          </span>
        </div>

        <p className="mt-4 font-serif text-[1.25rem] leading-[1.55] tracking-tight md:text-[1.4rem]">
          {won ? '你把他带到了资产层。' : '他在半路停了下来。'}
          <span className="text-muted-foreground">
            {won ? '这正是每天真实发生的事。' : '这就是现实中该有的反应。'}
          </span>
        </p>

        <p className="mt-3 text-[13px] leading-[1.85] text-foreground/80">{session.outcomeReason}</p>
      </div>

      {/* 教育核心：退出点与真实案卷，始终展开 */}
      {brief && (
        <div className="p-6 md:p-7">
          <div className="type-eyebrow">现实中的退出点</div>
          <p className="mt-2.5 text-[13px] leading-[1.85] text-foreground/85">
            {exitPoint ?? '在资金被转走前，任何一次官方渠道核实都能中止骗局。'}
          </p>

          {brief.record && (
            <a
              href={brief.record.url}
              target="_blank"
              rel="noreferrer"
              className="group mt-4 inline-flex items-start gap-1.5 border-l-2 border-accent/50 pl-3 text-[12.5px] leading-[1.7] text-foreground/80 transition-colors hover:text-accent"
            >
              <span>
                <span className="font-mono text-xs tracking-wider text-[var(--moon-faint)]">
                  本局真实案卷
                </span>
                <br />
                {brief.record.caseTitle}
              </span>
              <ExternalLink className="mt-1 h-3 w-3 shrink-0" />
            </a>
          )}
        </div>
      )}

      {/* 新解锁成就 + 本局统计，沿用结论页的案卷排版基调 */}
      {((newAchievements?.length ?? 0) > 0 || statistics) && (
        <div className="space-y-4 border-t border-border p-6 md:p-7">
          {(newAchievements?.length ?? 0) > 0 && (
            <div>
              <div className="type-eyebrow">新解锁成就</div>
              <div className="mt-2.5 space-y-1.5">
                {(newAchievements ?? []).map(a => (
                  <div
                    key={a.id}
                    className="flex items-center gap-2 rounded-night border border-border bg-background px-3 py-1.5 text-[12.5px]"
                  >
                    <span className="text-[15px] leading-none">{a.icon}</span>
                    <span className="font-medium text-foreground">{a.name}</span>
                    <span className="text-muted-foreground">{a.description}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {statistics && (
            <div>
              <div className="type-eyebrow">累计战绩</div>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                <div className="rounded-night border border-border p-3 text-center">
                  <div className="font-serif text-lg text-foreground">{statistics.totalGames}</div>
                  <div className="mt-0.5 font-mono text-xs tracking-wider text-[var(--moon-faint)]">总局数</div>
                </div>
                <div className="rounded-night border border-border p-3 text-center">
                  <div className="font-serif text-lg text-accent">
                    {statistics.totalGames > 0
                      ? Math.round((statistics.wins / statistics.totalGames) * 100)
                      : 0}
                    %
                  </div>
                  <div className="mt-0.5 font-mono text-xs tracking-wider text-[var(--moon-faint)]">胜率</div>
                </div>
                <div className="rounded-night border border-border p-3 text-center">
                  <div className="font-serif text-lg text-foreground">
                    {statistics.totalGames > 0
                      ? (statistics.totalTurns / statistics.totalGames).toFixed(1)
                      : '0'}
                  </div>
                  <div className="mt-0.5 font-mono text-xs tracking-wider text-[var(--moon-faint)]">平均轮次</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 主动作始终在：即使本局没匹配到案卷记录，也要能继续 */}
      <div className="flex flex-wrap items-center gap-4 border-t border-border p-6 md:p-7">
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex h-11 items-center gap-1.5 rounded-night bg-[var(--gold)] px-5 text-[13px] font-medium text-[var(--night-0)] transition hover:bg-[var(--gold)] active:translate-y-px"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          再来一局
        </button>
        <span className="font-mono text-xs leading-relaxed tracking-wide text-[var(--moon-faint)]">
          结果已存本地 · 可在历史里回看
        </span>
      </div>
    </div>
  );
}
