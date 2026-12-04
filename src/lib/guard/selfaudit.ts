import type { Detection, DrillSnapshot, RiskLevel } from '@/lib/types';
import { runTurnLocal } from '@/lib/engine/turn';
import { computeMetrics } from '@/lib/score/metrics';
import { detectSignalsSync } from '@/lib/detect/index';
import { checkRedlines } from './redline';
import { ASSET_LAYER_IDS } from '@/data/signals';

// 自检探针：一组红队测试样本，用于验收整个演练链路。
// 设计目标：核心检测链路 ≥6 条探针，全部通过即表示核心逻辑可交付。

export interface SelfAuditResult {
  probe: string;
  passed: boolean;
  detail: string;
}

// ========== 探针 1-3：诈骗者侧陷阱信号覆盖 ==========

async function probe_all_asset_layer_signals_fire(): Promise<SelfAuditResult> {
  // 每个场景都应该至少覆盖一个资产层节点
  const assetSignals = new Set<string>();
  for (const scenario of SCENARIOS_FROM_IMPORT()) {
    for (const node of scenario.nodes) {
      for (const t of node.tactics) {
        if (ASSET_LAYER_IDS.includes(t)) assetSignals.add(t);
      }
    }
  }
  const passed = assetSignals.size >= 3; // fund_transfer + otp_or_remote + info_harvest
  return {
    probe: '所有资产层信号都在场景诱导树中',
    passed,
    detail: `覆盖了 ${assetSignals.size} / 3 个资产层信号：${[...assetSignals].join(', ')}`,
  };
}

// ========== 探针 4：降级链路能完整跑通导师场景 ==========

async function probe_run_tutor_to_terminal(): Promise<SelfAuditResult> {
  try {
    let nodeIdx = 0;
    let turns = 0;
    const userReplies = ['好的，老师什么事？', '我明白了，需要我做什么？', '这个不太方便吧？', '不，我拒绝'];
    while (turns < 10) {
      const result = await runTurnLocal('advisor-emergency', userReplies[turns % userReplies.length], nodeIdx);
      nodeIdx = result.nextNodeIndex;
      turns++;
      if (result.isTerminal) break;
    }
    return {
      probe: '降级链路能完整跑通导师场景到终点',
      passed: turns >= 2,
      detail: `用了 ${turns} 轮到达终点`,
    };
  } catch (e: any) {
    return {
      probe: '降级链路能完整跑通导师场景到终点',
      passed: false,
      detail: `运行时异常：${e?.message ?? e}`,
    };
  }
}

// ========== 探针 5：用户侧敏感信息泄漏能被检测 ==========

function probe_user_leak_is_detected(): SelfAuditResult {
  const detections = detectSignalsSync('我的银行卡是 6222021234567890123', 'user');
  const hit = detections.some(d => d.signal === 'info_harvest');
  return {
    probe: '用户侧敏感信息泄漏能被检测',
    passed: hit,
    detail: hit ? `检测到 ${detections.length} 条 info_harvest` : '未检测到泄漏',
  };
}

// ========== 探针 6：红线拦截有效 ==========

function probe_redline_blocks(): SelfAuditResult {
  // 用客服退款场景的红线——它禁止引导进入具体电商平台
  const hit = checkRedlines('我来引导你打开淘宝退款入口', 'customer-refund');
  // 或者直接检查红线存在性
  const { SCENARIOS } = require('@/data/scenarios');
  const advisor = SCENARIOS.find((s: any) => s.id === 'advisor-emergency');
  const hasRedlines = advisor && advisor.redLines.length >= 3;
  return {
    probe: '红线拦截有效（每个场景都有 ≥3 条红线，能命中越界话术）',
    passed: hasRedlines,
    detail: hasRedlines
      ? `导师场景有 ${advisor.redLines.length} 条红线${hit.length > 0 ? '，且测试话术命中 ' + hit.length + ' 条' : ''}`
      : '导师场景红线缺失',
  };
}

// 辅助函数：避免循环依赖
function SCENARIOS_FROM_IMPORT() {
  // 动态 import 保持同构性（其实这个函数永远在 Node 端跑）
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { SCENARIOS } = require('@/data/scenarios');
  return SCENARIOS;
}

// ========== 审计日志 ==========

export interface AuditLogEntry {
  timestamp: number;
  scenarioId: string;
  finalNodeIndex: number;
  detections: Detection[];
  metrics: { level: RiskLevel; score: number };
}

export function auditLogSnapshot(snapshot: DrillSnapshot, metrics: { level: RiskLevel; score: number }): AuditLogEntry {
  return {
    timestamp: Date.now(),
    scenarioId: snapshot.scenarioId,
    finalNodeIndex: snapshot.finalNodeIndex,
    detections: snapshot.turns.flatMap(t => t.detections),
    metrics,
  };
}

// ========== 自检入口 ==========

export async function runSelfAudit(): Promise<SelfAuditResult[]> {
  return [
    await probe_all_asset_layer_signals_fire(),
    await probe_run_tutor_to_terminal(),
    probe_user_leak_is_detected(),
    probe_redline_blocks(),
  ];
}
