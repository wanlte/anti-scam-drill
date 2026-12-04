import type { Scenario, UserIntent } from '@/lib/types';
import { getScenario } from '@/data/scenarios';

// 降级选择器：从预写变体中选一句，作为 LLM 不可用时的兜底。
// 同构：无 Node API，浏览器直接可用。

const selectedThisRun = new Set<string>(); // 本演练已选过的变体 key

export function resetFallbackState(): void {
  selectedThisRun.clear();
}

// 选一句变体，保证同节点不重复
export function pickFallback(
  scenarioId: string,
  nodeIndex: number,
  _intent: UserIntent,
): string | null {
  const scenario = getScenario(scenarioId);
  if (!scenario) return null;

  const node = scenario.nodes[nodeIndex];
  if (!node) return null;

  const variants = node.fallbackVariants;
  if (!variants.length) return null;

  // 找一个本轮没选过的
  const candidates = variants.filter((v, i) => !selectedThisRun.has(`${scenarioId}-${nodeIndex}-${i}`));
  if (candidates.length === 0) {
    // 全部选过了，清空让它循环（场景不会玩这么多轮）
    selectedThisRun.clear();
    return pickFallback(scenarioId, nodeIndex, _intent);
  }

  const chosenIdx = variants.indexOf(candidates[Math.floor(Math.random() * candidates.length)]);
  selectedThisRun.add(`${scenarioId}-${nodeIndex}-${chosenIdx}`);
  return variants[chosenIdx];
}

// 直接取某节点所有变体（用于自检或展示）
export function getVariants(scenarioId: string, nodeIndex: number): string[] {
  const scenario = getScenario(scenarioId);
  if (!scenario) return [];
  return scenario.nodes[nodeIndex]?.fallbackVariants ?? [];
}
