// 统计更新逻辑：从会话结果更新统计数据

import { loadStatistics, updateStatistics, type ReverseStatistics } from './statistics';
import type { ReverseSession } from '@/lib/engine/reverse';

export type { ReverseStatistics };

export function updateStatisticsFromSession(
  session: ReverseSession,
  allSignals: string[],
): ReverseStatistics {
  if (session.outcome === 'continuing') {
    return loadStatistics();
  }

  const current = loadStatistics();
  const won = session.outcome === 'won';
  const turns = session.turns;
  const signals = allSignals.length;

  return updateStatistics(current, won, turns, signals);
}
