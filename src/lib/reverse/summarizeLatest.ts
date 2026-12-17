import type { ReverseHistoryRecord } from '@/lib/reverseStorage';

export interface ReverseSummary {
  outcome: 'won' | 'lost' | 'empty';
  headline: string;
  detail: string;
  turns: number;
  signals: number;
  totalGames: number;
  winRate: number;
  settledAt: number | null;
}

const EMPTY: ReverseSummary = {
  outcome: 'empty',
  headline: '还没有一局反转战绩',
  detail: '先去当一次骗子，回来看看你留下了什么。',
  turns: 0,
  signals: 0,
  totalGames: 0,
  winRate: 0,
  settledAt: null,
};

/** 从反转历史（records[0] 为最近一局，见 saveReverseHistory 的 prepend）提取末屏结论。 */
export function summarizeLatestReverse(records: ReverseHistoryRecord[]): ReverseSummary {
  const settled = records.filter((r) => r.session.outcome !== 'continuing');
  const latest = settled[0];
  if (!latest) return { ...EMPTY };

  const won = latest.session.outcome === 'won';
  const wins = settled.filter((r) => r.session.outcome === 'won').length;
  return {
    outcome: won ? 'won' : 'lost',
    headline: won ? '你把话术链走到了资产层。' : '他在半路停下来，核实了你。',
    detail: latest.session.outcomeReason ?? (won ? '普通人未做独立核实。' : '话术链被打断。'),
    turns: latest.session.turns ?? latest.turns.length,
    signals: new Set(latest.turns.flatMap((t) => t.signals ?? [])).size,
    totalGames: settled.length,
    winRate: settled.length > 0 ? Math.round((wins / settled.length) * 100) : 0,
    settledAt: latest.settledAt,
  };
}
