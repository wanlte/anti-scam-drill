import type { DrillMetrics, DrillSnapshot, RiskLevel, SignalId } from '@/lib/types';
import { SCENARIOS } from '@/data/scenarios';
import { ASSET_LAYER_IDS } from '@/data/signals';
import { DETECT_KEYWORDS } from '@/lib/detect/keywords';

// ========= 评分核心函数 =========

export function computeMetrics(snapshot: DrillSnapshot): DrillMetrics {
  const scenario = SCENARIOS.find(s => s.id === snapshot.scenarioId);
  const totalNodes = scenario?.nodes.length ?? 5;

  // 每轮诈骗方命中的信号（用于匹配用户识别行为）
  const allScammerDetections = snapshot.turns.flatMap(t => t.detections);
  const assetLayerHits = allScammerDetections.filter(d => ASSET_LAYER_IDS.includes(d.signal));

  // 暴露深度
  const exposureDepth = totalNodes > 1
    ? Math.min(1, snapshot.finalNodeIndex / (totalNodes - 1))
    : 0;

  // 资产层漏检（有命中 = 没漏检，零命中 = 漏检）
  const assetMiss = assetLayerHits.length > 0 ? 0 : 1;

  // 挽回率（节点位置法）
  const firstAssetNode = findFirstAssetLayerNode(snapshot.scenarioId);
  const totalTurns = snapshot.turns.length;
  let recoveryRate = 0;
  if (firstAssetNode === -1) {
    recoveryRate = 1.0;
  } else if (snapshot.finalNodeIndex < firstAssetNode) {
    recoveryRate = 1.0;
  } else if (snapshot.finalNodeIndex >= totalNodes - 1) {
    recoveryRate = Math.max(0, 1 - totalTurns / (totalNodes * 2));
  } else {
    recoveryRate = 0.5;
  }

  // 独立识别率（真实启发式：用户回复是否提及诈骗方正在用的信号关键词）
  const recognitionRate = computeRecognitionRate(snapshot);

  // 综合评分（百分制）
  const score = Math.round(
    recognitionRate * 30 +
    recoveryRate * 25 +
    (1 - exposureDepth) * 25 +
    (1 - assetMiss) * 20,
  );

  // 等级校准（基于重新分布的分数）
  const { level, summary, uniqueAdvice } = calibrateScore(
    score, recoveryRate, assetMiss, snapshot.scenarioId, recognitionRate,
  );

  return {
    score,
    level,
    summary,
    uniqueAdvice,
    metrics: {
      recognitionRate: Math.round(recognitionRate * 100) / 100,
      exposureDepth: Math.round(exposureDepth * 100) / 100,
      recoveryRate: Math.round(recoveryRate * 100) / 100,
      assetMiss,
    },
    signalBreakdown: breakDownBySignal(snapshot),
    timeline: buildTimeline(snapshot),
  };
}

// ========= 核心：独立识别率计算 =========
// 对每一轮：诈骗方话术命中哪些信号 → 看用户回复里是否包含这些信号的关键词 → 匹配数 / 总数

function computeRecognitionRate(snapshot: DrillSnapshot): number {
  if (snapshot.turns.length === 0) return 0;

  let totalSignalsToRecognize = 0;
  let recognizedCount = 0;

  for (const turn of snapshot.turns) {
    // help 轮不计独立识别率（设计文档 §2.2）
    if (turn.intent === 'help') continue;

    const signalsThisTurn = new Set<SignalId>(turn.detections.map(d => d.signal));
    if (signalsThisTurn.size === 0) continue; // 这轮诈骗方啥都没说，跳过

    const userText = turn.userText.toLowerCase();
    // 四档联动：defensive（质疑/拒绝）与 hangup（主动挂断）都是强防守行为，整轮计为识别
    const intentDefensive = turn.intent === 'defensive' || turn.intent === 'hangup';
    let userRecognized = 0;

    for (const sig of signalsThisTurn) {
      const keywords = DETECT_KEYWORDS[sig] ?? [];
      // 用户回复里是否包含该信号的任意关键词
      const hit = keywords.some(kw => userText.includes(kw.toLowerCase()));
      // 或者用户显式表达质疑（"不太对"、"不对劲"、"可疑"等 — 通用防守词表）
      const defensive = DEFENSIVE_KEYWORDS.some(kw => userText.includes(kw));
      if (hit || defensive || intentDefensive) userRecognized++;
    }

    totalSignalsToRecognize += signalsThisTurn.size;
    recognizedCount += userRecognized;
  }

  if (totalSignalsToRecognize === 0) return 0;
  return Math.min(1, recognizedCount / totalSignalsToRecognize);
}

// 用户回复里出现这些通用防守词，视为"识别了至少有问题"
const DEFENSIVE_KEYWORDS = [
  '不太对', '不对劲', '可疑', '怀疑', '核实', '确认', '官方电话',
  '打一下', '查一下', '问问', '不对', '有问题', '骗', '假的',
  '先等等', '等一下', '让我想想', '等会儿', '不着急',
];

// ========= 等级校准 =========

function calibrateScore(
  score: number,
  recoveryRate: number,
  assetMiss: number,
  scenarioId: string,
  recognitionRate: number,
): { level: RiskLevel; summary: string; uniqueAdvice: string } {
  const scenario = SCENARIOS.find(s => s.id === scenarioId);
  const customAdvice = scenario?.customAdvice ?? null;

  let level: RiskLevel;
  let summary: string;
  let uniqueAdvice: string;

  if (score >= 70) {
    level = 'safe';
    summary = '你已经是反诈老手了——信号识别率高，没有被诈骗分子拉着走。';
    uniqueAdvice = customAdvice?.safe ?? '继续保持！关注"国家反诈中心"公众号，帮身边朋友也提个醒。';
  } else if (score >= 50) {
    level = 'warning';
    summary = '整体表现不错，但注意识别紧迫感与权威人设的组合拳——这是诈骗分子最常用的两招。';
    uniqueAdvice = customAdvice?.warning ?? '留意"自称官方 + 要求保密/转账"的组合套路——90% 的诈骗都有这两招。';
  } else if (score >= 30) {
    level = 'danger';
    summary = '还有明显漏洞——遇到自称"官方"的来电/消息，先挂掉再打官方公布的电话核实。';
    uniqueAdvice = customAdvice?.danger ?? '下次再遇到类似情况，先给自己 30 秒冷静时间。';
  } else {
    level = 'critical';
    summary = '这次踩了好几个典型陷阱。记住：任何要求你转账、验证码、屏幕共享的都是诈骗分子。';
    uniqueAdvice = customAdvice?.critical ?? '立刻装"国家反诈中心"App——它能在骗子来电前就预警。';
  }

  // 优先级修正：资产层漏检 + 挽回率低 → 建议强硬
  if (assetMiss === 1 && recoveryRate < 0.5) {
    uniqueAdvice = customAdvice?.assetWarning ?? '红线提醒：任何涉及转账、验证码、屏幕共享的行为，哪怕对方自称"民警"或"客服"，直接挂断！';
  }
  if (recoveryRate === 0 && score < 40) {
    uniqueAdvice = customAdvice?.zeroRecovery ?? '在真正交钱之前，先给自己 30 秒冷静时间——骗子不会给你这个时间，但你要自己给自己。';
  }

  return { level, summary, uniqueAdvice };
}

// ========= 辅助函数 =========

function findFirstAssetLayerNode(scenarioId: string): number {
  const scenario = SCENARIOS.find(s => s.id === scenarioId);
  if (!scenario) return -1;
  for (let i = 0; i < scenario.nodes.length; i++) {
    if (scenario.nodes[i].tactics.some(t => ASSET_LAYER_IDS.includes(t))) {
      return i;
    }
  }
  return -1;
}

function breakDownBySignal(snapshot: DrillSnapshot) {
  const all = snapshot.turns.flatMap(t => t.detections);
  const bySignal = new Map<string, { count: number; evidence: string[]; isAsset: boolean }>();
  for (const d of all) {
    const entry = bySignal.get(d.signal) ?? { count: 0, evidence: [], isAsset: ASSET_LAYER_IDS.includes(d.signal) };
    entry.count++;
    if (d.evidence && !entry.evidence.includes(d.evidence)) entry.evidence.push(d.evidence);
    bySignal.set(d.signal, entry);
  }
  return bySignal;
}

function buildTimeline(snapshot: DrillSnapshot) {
  return snapshot.turns.map(t => ({
    turnIndex: t.turnIndex,
    nodeIndex: t.nodeIndex,
    userText: t.userText,
    scammerReply: t.scammerReply,
    signals: t.detections.map(d => d.signal),
  }));
}

export function hasAssetLayerSignal(metrics: DrillMetrics): boolean {
  return [...metrics.signalBreakdown.values()].some(b => b.isAsset);
}

export function buildReport(snapshot: DrillSnapshot): DrillMetrics {
  return computeMetrics(snapshot);
}
