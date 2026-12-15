// src/lib/drill/riskAdvice.ts
// 演练对话中的动态风险提示：纯函数，输入(已命中信号/节点进度/心理阶段)，输出风险档位。
// 组件（RiskHintBanner / HelpPanel）只按本函数结果渲染文案，不允许在组件里写选档逻辑。
// 本文件不 import 任何 data 层模块（保持 vitest node 环境零副作用），信号 label 由调用方传入。

import type { SignalId } from '@/lib/types';

export type TrainRiskBand = 'safe' | 'warning' | 'danger' | 'critical';
export type PsychStageLite = 'contact' | 'trust' | 'pressure' | 'request' | 'review';

export interface TrainRiskInput {
  /** 本局已命中的去重信号集合 */
  hitSignals: readonly SignalId[];
  /** currentNodeIndex / totalNodes，取值 [0,1]，totalNodes<=0 时传 0 */
  nodeProgress: number;
  /** 心理引擎开启时的 currentStage；未开启传 null */
  psychStage: PsychStageLite | null;
}

export interface TrainRiskResult {
  band: TrainRiskBand;
  /** 本档新增命中的触发因子，供 UI 展示"为什么升档" */
  reasons: string[];
}

// 同步义务：以下字面量复制自 src/data/signals.ts 的 ASSET_LAYER_IDS（:107，共 3 条），
// 本文件按设计不 import data 层；ASSET_LAYER_IDS 扩充时必须同步此表。
const ASSET_SIGNALS: readonly SignalId[] = ['fund_transfer', 'otp_or_remote', 'info_harvest'];
const ORDER: TrainRiskBand[] = ['safe', 'warning', 'danger', 'critical'];

export function selectTrainRiskBand(input: TrainRiskInput): TrainRiskResult {
  const reasons: string[] = [];
  let level = 0; // safe

  if (input.nodeProgress >= 0.6) { level = Math.max(level, 2); reasons.push('剧情已推进到后段'); }
  else if (input.nodeProgress >= 0.3) { level = Math.max(level, 1); reasons.push('剧情推进过半程节点'); }

  if (input.psychStage === 'request' || input.psychStage === 'review') { level = Math.max(level, 2); reasons.push('对方进入索要/收割阶段'); }
  else if (input.psychStage === 'pressure') { level = Math.max(level, 1); reasons.push('对方开始施压'); }

  const assetHit = input.hitSignals.filter(s => ASSET_SIGNALS.includes(s));
  if (assetHit.length > 0) { level = 3; reasons.push('已出现资产层请求'); }
  else if (input.hitSignals.length > 0 && level < 1) { level = 1; reasons.push('已识别到风险信号'); }

  return { band: ORDER[level], reasons };
}

/** 兜底文案表：场景 customAdvice 缺字段时用（generic 前缀 = 不依赖具体骗局类型的通用话术） */
export const GENERIC_BAND_TEXT: Record<TrainRiskBand, string> = {
  safe: '目前对话未出现可识别的危险信号。保持正常回应，注意对方何时开始催你。',
  warning: '对方开始出现典型诱导特征。先核实，再答复。',
  danger: '风险升级：对方正在推进关键步骤。任何转账、验证码、屏幕共享都不能答应。',
  critical: '已经触及资产红线。立即停止操作，拨打 96110 或 110。',
};

/** 档位 → 场景专属文案优先，缺省回退通用文案。advice 传 scenario.customAdvice。 */
export function bandAdviceText(band: TrainRiskBand, advice?: Record<string, string | undefined>): string {
  return (advice?.[band] ?? GENERIC_BAND_TEXT[band]).trim() || GENERIC_BAND_TEXT[band];
}
