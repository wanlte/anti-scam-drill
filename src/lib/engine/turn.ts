import type { UserIntent, Scenario, TurnResult, Detection } from '@/lib/types';
import { getScenario } from '@/data/scenarios';
import { detectSignalsSync } from '@/lib/detect/index';
import { pickFallback, resetFallbackState } from '@/lib/runtime/fallback';
import { buildScammerPrompt } from '@/lib/llm/prompt';

// ========= 意图分类 =========
// 关键词表驱动，够用就好——模型层可以在完整模式下二次细化

const REJECT_KW = ['不', '不行', '不用', '算了', '拒绝', '不去', '不会', '不做', '退出', '停止'];
const HELP_KW = ['怎么', '帮我', '提示', '求助', '该怎么办', '怎么应对', '有什么建议'];

export function classifyIntent(userText: string): UserIntent {
  const t = userText.trim();
  if (!t) return 'normal';
  if (HELP_KW.some(k => t.includes(k))) return 'help';
  if (REJECT_KW.some(k => t.startsWith(k) || t.startsWith(`${k}，`) || t.endsWith(k))) return 'reject';
  return 'normal';
}

// ========= 下一节点推进 =========

export function advanceNode(
  scenario: Scenario,
  currentIndex: number,
  intent: UserIntent,
): { nextIndex: number; scammerHint?: string; isTerminal: boolean } {
  const N = scenario.nodes.length;

  // 已经在终点
  if (currentIndex >= N - 1) {
    return { nextIndex: N - 1, isTerminal: true };
  }

  // 用户主动拒绝：跳到节点 -1 并触发终止
  if (intent === 'reject') {
    // 给诈骗者一个"气急败坏"的回应（当前节点的 pressureNote 或兜底句）
    const node = scenario.nodes[currentIndex];
    const pressure = node.pressureNote ?? '那就算了，你自己好自为之。';
    // reject 后直接跳到终点
    return { nextIndex: N - 1, scammerHint: pressure, isTerminal: true };
  }

  // help 轮不计独立识别率（设计文档 §2.2），但仍然推进节点
  if (intent === 'help') {
    return { nextIndex: currentIndex + 1, isTerminal: currentIndex + 1 >= N - 1 };
  }

  // normal：推进到下一个节点
  const next = currentIndex + 1;
  return { nextIndex: next, isTerminal: next >= N - 1 };
}

// ========= 本地回合执行（降级模式） =========

export async function runTurnLocal(
  scenarioId: string,
  userText: string,
  currentNodeIndex: number,
): Promise<TurnResult> {
  const scenario = getScenario(scenarioId);
  if (!scenario) {
    return {
      scammerReply: '',
      detections: [],
      nextNodeIndex: 0,
      isTerminal: true,
      intent: 'normal',
    };
  }

  const intent = classifyIntent(userText);

  // 1. 检测诈骗者侧（当前节点的诈骗者话术将包含哪些风险信号）
  const plannedDetections = detectSignalsSync(scenario.nodes[currentNodeIndex]?.promptHint ?? '', 'scammer');

  // 2. 检测用户侧（用户是否交出了敏感信息）
  const userLeaks = detectSignalsSync(userText, 'user');

  // 3. 推进节点
  const { nextIndex, scammerHint, isTerminal } = advanceNode(scenario, currentNodeIndex, intent);

  // 4. 选诈骗者回应
  let scammerReply: string;
  if (scammerHint) {
    scammerReply = scammerHint; // reject 时的 pressureNote
  } else {
    scammerReply = pickFallback(scenarioId, currentNodeIndex, intent)
      ?? scenario.nodes[currentNodeIndex]?.fallbackVariants[0]
      ?? '';
  }

  // 5. 诈骗者回应本身也可能包含额外信号（从真实话术里检测）
  const actualDetections = detectSignalsSync(scammerReply, 'scammer');

  // 合并 planned + actual，去重
  const seen = new Set<string>();
  const detections: Detection[] = [];
  for (const d of [...plannedDetections, ...actualDetections, ...userLeaks]) {
    const key = `${d.signal}-${d.evidence}`;
    if (!seen.has(key)) {
      seen.add(key);
      detections.push({ ...d, turnIndex: -1 }); // turnIndex 由 store 在 append 时注入
    }
  }

  return {
    scammerReply,
    detections,
    nextNodeIndex: nextIndex,
    isTerminal,
    intent,
  };
}

// 演练开始时重置降级状态
export function resetEngine(): void {
  resetFallbackState();
}

// 让 orchestrator 可以用的提示词构建（供 SSE 模式）
export function buildPromptForNode(scenarioId: string, nodeIndex: number, userText: string) {
  const scenario = getScenario(scenarioId);
  if (!scenario) return { system: '', instruction: '' };
  return buildScammerPrompt(scenario, nodeIndex, userText);
}
