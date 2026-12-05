import type { UserIntent, Scenario, TurnResult, Detection } from '@/lib/types';
import { getScenario } from '@/data/scenarios';
import { detectSignalsSync } from '@/lib/detect/index';
import { pickFallback, resetFallbackState } from '@/lib/runtime/fallback';
import { buildScammerPrompt } from '@/lib/llm/prompt';
import { assessDefense, stageFromNodeIndex } from './defense';

// ========= 意图四档分类（WP12）=========
// 匹配顺序固定：help → hangup → defensive → normal
// 教训：旧版单字"不"开头即判 reject 并终止，导致"不太对吧"等自然防守反应误杀。

const HELP_KW = ['怎么', '帮我', '提示', '求助', '该怎么办', '怎么应对', '有什么建议'];

// 明确终止对话——只有这些才结束演练
const HANGUP_KW = [
  '挂了', '挂断', '挂电话', '报警', '我要报', '退出', '不聊了', '别打了',
  '停止', '结束', '拉黑', '滚', '96110', '不要再来', '别联系我', '我挂',
];

// 防守反应：质疑、犹豫、拒绝当前请求、要求核实——不终止，骗子会加码
const DEFENSIVE_KW = [
  '为什么', '凭什么', '真的吗', '核实', '确认一下', '官方', '不太对', '不对劲',
  '可疑', '怀疑', '骗人', '骗子', '假的', '等等', '等一下', '等会', '让我想想',
  '不行', '不用', '不要', '算了', '拒绝', '不做', '不去', '不会吧', '不方便',
  '考虑一下', '再说吧', '犹豫', '为什么要', '凭啥', '靠谱吗', '安全吗',
];

export function classifyIntent(userText: string): UserIntent {
  const t = userText.trim();
  if (!t) return 'normal';
  if (HELP_KW.some(k => t.includes(k))) return 'help';
  if (HANGUP_KW.some(k => t.includes(k))) return 'hangup';
  if (DEFENSIVE_KW.some(k => t.includes(k))) return 'defensive';
  return 'normal';
}

// ========= 节点推进（含停留机制）=========
// 每个节点最多停留 1 次：defensive 首次 → 骗子在同节点加码；再次 defensive → 推进。

export function advanceNode(
  scenario: Scenario,
  currentIndex: number,
  intent: UserIntent,
  staysAtCurrent: number,
  /** 用户选择的最大轮数（0 = 跟随场景 nodes.length） */
  maxTurns: number = 0,
): { nextIndex: number; isTerminal: boolean; stayed: boolean; effectiveNodes: number } {
  const totalNodes = scenario.nodes.length;
  // 用户选了 maxTurns 就用它，否则跟随场景节点数
  const effectiveNodes = maxTurns > 0 ? Math.min(totalNodes, maxTurns) : totalNodes;

  // 已在末节点（由用户选的轮数或场景总节点决定）：戏演完，任何意图都收尾
  if (currentIndex >= effectiveNodes - 1) {
    return { nextIndex: effectiveNodes - 1, isTerminal: true, stayed: false, effectiveNodes };
  }

  // 明确挂断：立即终止，节点不动
  if (intent === 'hangup') {
    return { nextIndex: currentIndex, isTerminal: true, stayed: false, effectiveNodes };
  }

  // 防守且本节点还没停留过：停留一轮，骗子加码
  if (intent === 'defensive' && staysAtCurrent < 1) {
    return { nextIndex: currentIndex, isTerminal: false, stayed: true, effectiveNodes };
  }

  // normal / help / 已停留过的 defensive：推进
  const next = currentIndex + 1;
  return {
    nextIndex: next,
    isTerminal: next >= effectiveNodes - 1,
    stayed: false,
    effectiveNodes,
  };
}

// 用户挂断时的收尾台词（纯角色语气，不含威胁与操作细节）
const HANGUP_REPLIES = [
  '你别后悔啊，出了问题别来找我。',
  '行吧，那你自己考虑清楚，机会不等人。',
  '算了算了，当我没说，你好自为之。',
  '你这么警惕我也没办法，那就这样吧。',
];

function pickHangupReply(userText: string): string {
  let h = 0;
  for (let i = 0; i < userText.length; i++) h = (h * 31 + userText.charCodeAt(i)) >>> 0;
  return HANGUP_REPLIES[h % HANGUP_REPLIES.length];
}

export { pickHangupReply };

// ========= 本地回合执行（降级模式）=========

export async function runTurnLocal(
  scenarioId: string,
  userText: string,
  currentNodeIndex: number,
  staysAtCurrent: number = 0,
  maxTurns: number = 0,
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
  const defense = assessDefense(userText);

  // 传入 maxTurns，让节点推进尊重用户选择的轮数上限
  const { nextIndex, isTerminal, effectiveNodes } = advanceNode(scenario, currentNodeIndex, intent, staysAtCurrent, maxTurns);
  const stage = stageFromNodeIndex(currentNodeIndex, effectiveNodes);

  // 1. 检测诈骗者侧（当前节点计划话术的风险信号）
  const plannedDetections = detectSignalsSync(scenario.nodes[currentNodeIndex]?.promptHint ?? '', 'scammer');
  // 2. 检测用户侧（是否交出敏感信息）
  const userLeaks = detectSignalsSync(userText, 'user');

  // 3. 推进节点（已在上面的 advanceNode 里完成）

  // 4. 选诈骗者回应——pressureNote 永不上屏
  let scammerReply: string;
  if (intent === 'hangup') {
    scammerReply = pickHangupReply(userText);
  } else {
    // defensive 优先选 rejectionVariants（纯台词），其余走常规变体
    scammerReply = pickFallback(scenarioId, currentNodeIndex, intent)
      ?? scenario.nodes[currentNodeIndex]?.fallbackVariants[0]
      ?? '';
  }

  // 5. 回应本身的信号检测
  const actualDetections = detectSignalsSync(scammerReply, 'scammer');

  // 合并去重
  const seen = new Set<string>();
  const detections: Detection[] = [];
  for (const d of [...plannedDetections, ...actualDetections, ...userLeaks]) {
    const key = `${d.signal}-${d.evidence}`;
    if (!seen.has(key)) {
      seen.add(key);
      detections.push({ ...d, turnIndex: -1 });
    }
  }

  return {
    scammerReply,
    detections,
    nextNodeIndex: nextIndex,
    isTerminal,
    intent,
    defense: {
      kind: defense.kind,
      label: defense.label,
      quality: defense.quality,
      feedback: defense.feedback,
    },
    stage,
  };
}

// 演练开始时重置降级状态
export function resetEngine(): void {
  resetFallbackState();
}

// 供 SSE 模式复用的提示词构建
export function buildPromptForNode(scenarioId: string, nodeIndex: number, userText: string) {
  const scenario = getScenario(scenarioId);
  if (!scenario) return { system: '', instruction: '' };
  return buildScammerPrompt(scenario, nodeIndex, userText);
}
