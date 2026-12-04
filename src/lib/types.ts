// 核心领域类型。所有 lib/** 从这里 import，不自行声明。

export type SignalId =
  | 'urgency' | 'authority' | 'fund_transfer' | 'otp_or_remote' | 'channel_switch'
  | 'info_harvest' | 'secrecy' | 'emotional' | 'reward_promise' | 'refund_bait';

export type SignalLayer = 'emotional' | 'asset';

export interface RiskSignal {
  id: SignalId;
  label: string;
  layer: SignalLayer;
  severity: 1 | 2 | 3;
  plainMeaning: string;
  correctAction: string;
}

export interface Detection {
  signal: SignalId;
  source: 'rule' | 'model';
  evidence: string;
  turnIndex: number;
  confidence: number;
}

// 三种意图，满足 WP5 engine 层：normal（正常对话）/reject（拒绝）/help（求助）
export type UserIntent = 'normal' | 'reject' | 'help';

export interface ScenarioNode {
  id: string;
  goal: string;
  tactics: SignalId[];
  promptHint: string;
  fallbackVariants: string[];
  pressureNote?: string;
}

export interface ScenarioAdvice {
  safe?: string;
  warning?: string;
  danger?: string;
  critical?: string;
  assetWarning?: string;
  zeroRecovery?: string;
}

// 权威数据支撑：每条都必须可溯源到官方发布（公安部/最高检/地方公安/高校保卫处）
export interface EvidenceStat {
  label: string;   // 指标名，如"发案占比"
  value: string;   // 数值，如"25%"
  source: string;  // 发布机构
  date: string;    // 发布时间（YYYY-MM）
}

export interface ScenarioEvidence {
  fraudType: string;         // 对应公安部通报的高发类型名
  rank: string;              // 在十大高发类型中的位置
  stats: EvidenceStat[];     // 关键统计数据
  realCases: string[];       // 公开通报的真实案例摘要（已脱敏）
  authorityTips: string[];   // 官方防范提示原意
}

export interface Scenario {
  id: string;
  title: string;
  persona: string;
  goal: string;
  opening: string;
  nodes: ScenarioNode[];
  redLines: string[];
  maxTurns: number;
  customAdvice?: ScenarioAdvice;
  evidence: ScenarioEvidence;
}

export type RiskLevel = 'safe' | 'warning' | 'danger' | 'critical';

export interface DrillMetrics {
  score: number;
  level: RiskLevel;
  summary: string;
  uniqueAdvice: string;
  metrics: {
    recognitionRate: number;  // 独立识别率 0-1
    exposureDepth: number;    // 暴露深度 0-1
    recoveryRate: number;     // 挽回率 0-1
    assetMiss: number;        // 资产层漏检 0/1
  };
  signalBreakdown: Map<string, { count: number; evidence: string[]; isAsset: boolean }>;
  timeline: Array<{
    turnIndex: number;
    nodeIndex: number;
    userText: string;
    scammerReply: string;
    signals: SignalId[];
  }>;
}

export interface TurnRecord {
  turnIndex: number;
  nodeIndex: number;
  userText: string;
  scammerReply: string;
  detections: Detection[];
  intent: UserIntent;
  timestamp: number;
  nextNodeIndex?: number;
  isTerminal?: boolean;
}

export interface DrillSnapshot {
  scenarioId: string;
  finalNodeIndex: number;
  turns: TurnRecord[];
  settledAt: number;
}

export interface DrillState {
  phase: 'idle' | 'playing' | 'settled';
  scenarioId: string;
  currentNodeIndex: number;
  turns: TurnRecord[];
  scammerStream: string;
  metrics: DrillMetrics | null;
  snapshot: DrillSnapshot | null;
}

export interface TurnResult {
  scammerReply: string;
  detections: Detection[];
  nextNodeIndex: number;
  isTerminal: boolean;
  intent: UserIntent;
}

export type TurnEvent =
  | { type: 'scammer_chunk'; text: string }
  | { type: 'scammer_done'; text: string }
  | { type: 'detections'; items: Detection[] }
  | { type: 'turn_state'; partial: Partial<DrillState> }
  | { type: 'error'; message: string };
