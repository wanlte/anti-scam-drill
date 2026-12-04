import type { Scenario, UserIntent } from '@/lib/types';
import { getScenario } from '@/data/scenarios';

// 降级选择器：从预写变体中选一句，作为 LLM 不可用时的兜底。
// 同构：无 Node API，浏览器直接可用。
// WP12：defensive 意图优先走 rejectionVariants（被质疑时的加码台词），其余走常规变体。

const selectedThisRun = new Set<string>(); // 本演练已选过的变体 key

export function resetFallbackState(): void {
  selectedThisRun.clear();
}

// 选一句变体，保证同节点同池不重复
export function pickFallback(
  scenarioId: string,
  nodeIndex: number,
  intent: UserIntent,
): string | null {
  const scenario = getScenario(scenarioId);
  if (!scenario) return null;

  const node = scenario.nodes[nodeIndex];
  if (!node) return null;

  // defensive 优先用 rejectionVariants；缺省回退常规池
  const useRejectionPool = intent === 'defensive';
  const pool = useRejectionPool && node.rejectionVariants && node.rejectionVariants.length > 0
    ? node.rejectionVariants
    : node.fallbackVariants;
  const poolTag = useRejectionPool ? 'rej' : 'fb';

  if (!pool.length) return null;

  const candidates = pool.filter((v, i) => !selectedThisRun.has(`${scenarioId}-${nodeIndex}-${poolTag}-${i}`));
  if (candidates.length === 0) {
    // 本池选完：清掉本节点本池标记后循环（场景不会玩这么多轮）
    for (const k of [...selectedThisRun]) {
      if (k.startsWith(`${scenarioId}-${nodeIndex}-${poolTag}-`)) selectedThisRun.delete(k);
    }
    return pickFallback(scenarioId, nodeIndex, intent);
  }

  const chosenIdx = pool.indexOf(candidates[Math.floor(Math.random() * candidates.length)]);
  selectedThisRun.add(`${scenarioId}-${nodeIndex}-${poolTag}-${chosenIdx}`);
  return pool[chosenIdx];
}

// 直接取某节点所有常规变体（用于自检或展示）
export function getVariants(scenarioId: string, nodeIndex: number): string[] {
  const scenario = getScenario(scenarioId);
  if (!scenario) return [];
  return scenario.nodes[nodeIndex]?.fallbackVariants ?? [];
}
