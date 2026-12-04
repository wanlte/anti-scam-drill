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
  /** 理论/权威出处（WP12 理论可追溯） */
  theorySource: string;
}

export interface Detection {
  signal: SignalId;
  source: 'rule' | 'model';
  evidence: string;
  turnIndex: number;
  confidence: number;
}

// 四档意图（WP12）：
// normal    配合/陈述/顺着走
// defensive 质疑、犹豫、拒绝当前请求、要求核实——不终止对话，是教学核心时刻
// hangup    明确终止对话（挂断/报警/退出）
// help      求助，不计独立识别率
export type UserIntent = 'normal' | 'defensive' | 'hangup' | 'help';

export interface ScenarioNode {
  id: string;
  goal: string;
  tactics: SignalId[];
  promptHint: string;
  fallbackVariants: string[];
  /** 被用户质疑/防守时的纯角色台词（禁止放导演备注）。可选，缺省回退 fallbackVariants */
  rejectionVariants?: string[];
  /** 仅供给 LLM 的导演加压策略，禁止直接作为对话台词上屏 */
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

// ========= SJT 情景判断测验（WP12 教育有效性证据链）=========

export type QuizPhase = 'pre' | 'post' | 'retention';

export interface SjtOption {
  text: string;
  /** 防守质量分级：0 配合 / 1 犹豫 / 2 倾向核实 / 3 果断正确处置 */
  score: 0 | 1 | 2 | 3;
}

export interface SjtQuestion {
  id: string;
  signalId: SignalId;
  /** 理论/权威出处，与 About 方法论页共用引用体系 */
  theorySource: string;
  /** 消息截图式情境题干 */
  stem: string;
  options: SjtOption[];
  /** 作答完成后展示的解析 */
  explain: string;
}

export interface SjtResult {
  phase: QuizPhase;
  /** 实际得分 */
  score: number;
  /** 满分（题数 × 3） */
  total: number;
  at: number;
  questionIds: string[];
}

// ========= 真实案例展示模块 =========

export interface ScamCase {
  id: string;
  title: string;
  /** 简化受害者画像（虚构），帮助大学生共情 */
  victim: string;
  /** 涉案金额（人民币） */
  amount: string;
  /** 公开通报的来源与年份 */
  source: string;
  /** 对应公安部高发分类 */
  fraudCategory: string;
  /** 命中的风险信号（对应 SIGNALS 里的 id） */
  hitSignals: SignalId[];
  /** 诈骗者话术链（5-7 条关键台词，按顺序） */
  scammerLines: string[];
  /** 受害者真实行为链（对应每轮） */
  victimMoves: string[];
  /** 案件最终结局（钱追回 / 部分追回 / 无法追回 / 险些被骗） */
  outcome: string;
  /** 事后可操作的防范建议（3-5 条，具体可执行） */
  lessons: string[];
}

export interface DrillState {
  phase: 'idle' | 'playing' | 'settled';
  scenarioId: string;
  currentNodeIndex: number;
  /** 当前节点连续停留（defensive 未推进）的次数 */
  stayCount: number;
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
