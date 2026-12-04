// 核心领域类型，整个项目的类型基座。
// 所有 lib/** 文件必须从这里 import，不自行声明。

export type SignalId =
  | 'urgency' | 'authority' | 'fund_transfer' | 'otp_or_remote' | 'channel_switch'
  | 'info_harvest' | 'secrecy' | 'emotional' | 'reward_promise' | 'refund_bait';

export type SignalLayer = 'emotional' | 'asset';

export interface RiskSignal {
  id: SignalId;
  label: string;          // 报告用名，如"制造紧迫感"
  layer: SignalLayer;
  severity: 1 | 2 | 3;
  plainMeaning: string;   // 通俗说法
  correctAction: string;  // 正确做法
}

export interface Detection {
  signal: SignalId;
  source: 'rule' | 'model';
  evidence: string;       // 命中的原话片段
  turnIndex: number;
  confidence: number;     // 0-1
}

export type UserIntent = 'complied' | 'questioned' | 'refused' | 'stalled' | 'ambiguous';

export interface TurnRecord {
  index: number;
  role: 'scammer' | 'user';
  content: string;
  intent?: UserIntent;            // 仅 user 轮
  detections: Detection[];
  ts: number;
}

export interface ScenarioNode {
  id: string;
  goal: string;                   // 该节点想达成什么
  tactics: SignalId[];            // 会命中哪些信号
  promptHint: string;             // 给 LLM 的接话方向
  fallbackVariants: string[];     // 降级句库，≥4 变体
  pressureNote?: string;          // 用户提前拒绝时的加压策略
}

export interface Scenario {
  id: string;
  title: string;
  persona: string;                // 人设到"口气"级别
  goal: string;                   // 诈骗总目标
  opening: string;
  nodes: ScenarioNode[];          // 5 个
  redLines: string[];             // 绝不能说的内容
  maxTurns: number;
}

export interface DrillState {
  scenarioId: string;
  nodeIndex: number;
  depth: 1 | 2 | 3 | 4 | 5;
  userIntent: UserIntent | null;
  detections: Detection[];
  turns: TurnRecord[];
  hintsUsed: number;
  rescued: number;
  phase: 'idle' | 'scammer_typing' | 'user_turn' | 'settled' | 'report';
}

export interface DrillMetrics {
  independentRecognitionRate: { hit: number; total: number };
  exposureDepth: { reached: number; max: number };
  rescueCount: number;
  hintCount: number;
  assetLayerMisses: number;
  level: string;        // 等级 + 一句话诊断，如 "易被情感绑架"
  singleAction: string; // 唯一建议动作
}

// 演练状态的快照（settled 时冻结，用于报告）
export interface DrillSnapshot {
  scenarioId: string;
  nodes: TurnRecord[];       // 诈骗者侧的 5 个节点话术（用于报告时间线）
  turns: TurnRecord[];       // 完整对话（用户与诈骗者交替）
  detections: Detection[];  // 所有命中信号
  hintsUsed: number;
  rescued: number;
  metrics: DrillMetrics;
  settledAt: number;
}

// 一轮完整对话的结果（orchestrator 产出）
export interface TurnResult {
  scammerText: string;
  scammerDetections: Detection[];    // 对诈骗者这句话的检测
  userDetections: Detection[];        // 对用户这句话的检测（主要是 info_harvest）
  userIntent: UserIntent;
  nextNodeIndex: number;
  pressureApplied: boolean;
  phase: DrillState['phase'];
}

// 运行时事件（orchestrator async iterable 产出）
export type TurnEvent =
  | { type: 'scammer_chunk'; text: string }
  | { type: 'scammer_done'; text: string }
  | { type: 'detections'; items: Detection[] }
  | { type: 'turn_state'; partial: Partial<DrillState> }
  | { type: 'error'; message: string };
