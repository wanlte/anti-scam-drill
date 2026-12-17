// 首页十信号墙的分组口径：每个场景按节点里出现最多的 tactics 归入一个主信号。
// 纯函数，server/client 通用。

import type { Scenario, SignalId } from '@/lib/types';
import { SIGNALS } from '@/data/signals';

export function dominantSignal(scenario: Scenario): SignalId {
  const counts = new Map<SignalId, number>();
  for (const node of scenario.nodes) {
    for (const t of node.tactics) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  let best: SignalId = SIGNALS[0].id;
  let bestCount = -1;
  for (const s of SIGNALS) {
    const c = counts.get(s.id) ?? 0;
    if (c > bestCount) {
      best = s.id;
      bestCount = c;
    }
  }
  return best;
}
