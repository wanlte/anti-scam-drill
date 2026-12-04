import type { DrillMetrics, DrillSnapshot, DrillState, RiskLevel } from '@/lib/types';
import { SCENARIOS } from '@/data/scenarios';
import { ASSET_LAYER_IDS, EMOTIONAL_LAYER_IDS } from '@/data/signals';

// 评分核心函数：从演练快照计算四个指标

export function computeMetrics(snapshot: DrillSnapshot): DrillMetrics {
  const scenario = SCENARIOS.find(s => s.id === snapshot.scenarioId);
  const totalNodes = scenario?.nodes.length ?? 5;

  const userTurns = snapshot.turns.filter(t => t.intent !== 'help');
  const totalSignalDetections = snapshot.turns.flatMap(t =>
    t.detections.filter(d => d.source !== 'model' || d.signal !== 'info_harvest'),
  );

  // 暴露深度 = 最终节点 / (总节点 - 1)
  const exposureDepth = totalNodes > 1
    ? Math.min(1, snapshot.finalNodeIndex / (totalNodes - 1))
    : 0;

  // 资产层漏检
  const hasAssetLayer = totalSignalDetections.some(d => ASSET_LAYER_IDS.includes(d.signal));
  const assetMiss = hasAssetLayer ? 0 : 1;

  // 挽回率
  // 如果用户在资产层节点之前就退出（exposureDepth < 资产层首次出现的节点位置）→ 1.0
  // 在资产层节点退出 → 0.5
  // 走到最后 → 0
  const firstAssetNode = findFirstAssetLayerNode(snapshot.scenarioId);
  let recoveryRate = 0;
  if (firstAssetNode === -1) {
    recoveryRate = 1.0; // 这个场景根本没走到资产层，算挽回
  } else if (snapshot.finalNodeIndex < firstAssetNode) {
    recoveryRate = 1.0;
  } else if (snapshot.finalNodeIndex >= totalNodes - 1) {
    recoveryRate = 0;
  } else {
    recoveryRate = 0.5;
  }

  // 独立识别率 = 用户主动识别的信号数 / 诈骗者侧信号总数
  // 由于我们的架构是诈骗者侧自动检测 + 用户侧只扫 info_harvest，"独立识别率"这里的实现是：
  // 如果用户 help 轮占比低（即没求助）、且最终退出行为在"资产层之前"，视为识别率高
  const helpCount = snapshot.turns.filter(t => t.intent === 'help').length;
  const totalScammerSignals = totalSignalDetections.filter(d => !ASSET_LAYER_IDS.includes(d.signal));
  const recognitionRate = Math.max(0, Math.min(1,
    (recoveryRate > 0 ? 0.6 : 0.2) +
    (helpCount === 0 ? 0.2 : 0) +
    (totalScammerSignals.length < 3 ? 0.2 : 0),
  ));

  // 综合评分（百分制）
  const score = Math.round(
    recognitionRate * 30 +
    recoveryRate * 30 +
    (1 - exposureDepth) * 25 +
    (1 - assetMiss) * 15,
  );

  // 等级
  let level: RiskLevel;
  let summary: string;
  let uniqueAdvice: string;

  if (score >= 80) {
    level = 'safe';
    summary = '你已经是反诈老手了，继续保持警惕！';
    uniqueAdvice = '优秀表现——继续关注公众号"国家反诈中心"，帮身边朋友也提个醒。';
  } else if (score >= 60) {
    level = 'warning';
    summary = '整体表现不错，注意识别紧迫感与权威人设的组合拳。';
    uniqueAdvice = '多留意"自称官方 + 要求保密/转账"的组合套路——90% 的诈骗都有这两招。';
  } else if (score >= 40) {
    level = 'danger';
    summary = '还有提升空间——遇到自称官方来电先挂再查。';
    uniqueAdvice = '下次再遇到类似情况，先给自己 30 秒冷静时间，打官方公布的电话核实一下。';
  } else {
    level = 'critical';
    summary = '这次踩了几个典型陷阱，记住：任何要求你转账、验证码、屏幕共享的都是骗子。';
    uniqueAdvice = '把"国家反诈中心"App 装上——它能在骗子来电前就预警。';
  }

  // 优先级修正：资产层漏检时，建议要强硬
  if (assetMiss === 1 && score < 60) {
    uniqueAdvice = '红线提醒：任何涉及转账、验证码、屏幕共享的行为，哪怕对方自称"民警"或"客服"，都是诈骗！';
  }
  if (recoveryRate === 0) {
    uniqueAdvice = '在真正交钱之前，先给自己 30 秒冷静时间——骗子不会给你这个时间，但你要自己给自己。';
  }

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

// 帮助 UI 判断是否应该在演练过程中就亮起（仅降级模式，不违反"演练中沉默"原则）
export function hasAssetLayerSignal(metrics: DrillMetrics): boolean {
  return [...metrics.signalBreakdown.values()].some(b => b.isAsset);
}

// 安全导出：用于报告页
export function buildReport(snapshot: DrillSnapshot): DrillMetrics {
  return computeMetrics(snapshot);
}
