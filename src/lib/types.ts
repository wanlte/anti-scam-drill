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
  /** 对应真实案例库的行为结构族，用于关联案卷与复盘 */
  caseFamily?: string;
  /** 不同受害画像下的施压偏好与沟通风格 */
  personaProfiles?: ScenarioPersonaProfile[];
}

export interface ScenarioPersonaProfile {
  id: string;
  label: string;
  description: string;
  vulnerability: string;
  direction: string;
}

export type RiskLevel = 'safe' | 'warning' | 'danger' | 'critical';

/** 评分维度读数。报告页按此逐项展开，value 恒为 0-1 */
export interface ScoreDimension {
  key: 'judgment' | 'asset' | 'timing' | 'info';
  label: string;
  /** 0-1，越高越好 */
  value: number;
  /** 权重，四项相加为 1 */
  weight: number;
  /** 一句话说明这个分数是怎么来的（面向用户） */
  detail: string;
}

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
    /** 该轮的语义判定（新评分引入；旧快照在读取时现场补齐） */
    appraisal?: import('@/lib/score/appraisal').TurnAppraisal;
  }>;
  // ===== 新评分引入的字段，全部可选：历史 localStorage 记录没有这些键 =====

  /** 逐轮语义判定。旧记录缺省时由 userText 现场补算 */
  appraisals?: import('@/lib/score/appraisal').TurnAppraisal[];
  /** 已发生且不可撤销的后果，按发生顺序累加 */
  consequences?: import('@/lib/phone/types').Consequence[];
  /** 实际损失金额（元）。仅计 money_lost */
  totalLoss?: number;
  /** 一句话的回合结论，如"6 轮里识破 2 轮、上钩 2 轮" */
  verdictSummary?: string;
  /** 四个评分维度的明细 */
  dimensions?: ScoreDimension[];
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
  /** 本回合的防守动作质量，由 defense.ts 评估 */
  defense?: {
    kind: string;
    label: string;
    quality: number;
    feedback: string;
  };
  /** 本回合对应的话术链阶段 */
  stage?: string;
}

export interface DrillSnapshot {
  scenarioId: string;
  finalNodeIndex: number;
  /** 本次演练的最大轮数（用户选择或场景默认） */
  maxTurns: number;
  turns: TurnRecord[];
  settledAt: number;
  /** 开始前配置：学习者身份、对方画像 id 与是否盲抽（仅用于复盘和报告展示；旧记录缺省为 undefined） */
  learnerId?: string;
  scammerPersonaId?: string;
  blind?: boolean;
  /**
   * 心理引擎轨迹（仅心理引擎开启时存在；旧记录缺省为 undefined）。
   * 报告页据此还原"每一轮的情绪变化与阶段推进"，无需重跑引擎。
   */
  psychology?: PsychologySnapshot;
}

/**
 * 演练结束时冻结的心理轨迹，用于报告中还原心理时间线。
 * 只存原始事实（每轮向量 + 每轮阶段变化原因），所有展示指标由读取方现算，
 * 避免把公式结果写进本地存储后与代码版本脱钩。
 */
export interface PsychologySnapshot {
  history: import('@/lib/psychology/types').PsychologyHistoryEntry[];
  /** 最后一轮的 5 维向量 */
  finalEmotionVector: import('@/lib/psychology/types').EmotionVector;
  /** 用户自述已转出/已投入的累计金额（元） */
  committedAmount: number;
}

// ========= SJT 情景判断测验（WP12 教育有效性证据链）=========

/** practice = 再练一卷：写同一 quiz 存储桶，但不作为前测基线参与前后对比。 */
export type QuizPhase = 'pre' | 'post' | 'retention' | 'practice';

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
  /** 题型：缺省视为单选，旧 SJT 题库无需改动 */
  kind?: 'single' | 'multiple';
}

export interface SjtResult {
  phase: QuizPhase;
  /** 实际得分 */
  score: number;
  /** 满分（题数 × 3） */
  total: number;
  at: number;
  questionIds: string[];
  /**
   * 逐信号得分（新字段，旧记录缺省）。
   * 只记录做过题的信号；用于推荐头「最钝信号」与成绩单分组分。
   */
  signalScores?: Partial<Record<SignalId, { gained: number; max: number }>>;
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

// ========= 人物画像系统（WP14）=========
// 画像 = 诈骗者/受害者的"人味"层：姓名、头像、年龄、语气色彩、口头禅、背景故事。
// 与 Scenario.persona（伪装身份/角色语气）叠加，让 LLM 能代入一个具体的人，而不是念台词。

export interface Persona {
  id: string;
  /** 化名/称呼 */
  name: string;
  /** emoji 头像（形象展示） */
  avatar: string;
  /** 年龄/年龄段 */
  age: string;
  /** 语气色彩，如"高冷专业""热情亲切""慌张急促" */
  tone: string;
  /** 口头禅（3-5 条） */
  catchphrases: string[];
  /** 一句话背景故事，让角色有具体人格 */
  backstory: string;
  /** 若为某场景默认画像，记录所属场景 id */
  defaultForScenario?: string;
  /** 用户自定义画像标记 */
  custom?: boolean;
}

// 反转挑战的"AI 普通人"受害者画像：身份 + 性格防守习惯 + 需警惕的弱点（防守视角）
export interface CivilianPersona {
  id: string;
  name: string;
  avatar: string;
  /** 身份画像，如"大二学生""退休老人" */
  profile: string;
  /** 性格与防守习惯描述 */
  personality: string;
  /** 容易被骗的薄弱点（防守视角，用于教学：这类人最该警惕什么） */
  watchouts: string[];
  /** 口头禅 */
  catchphrases: string[];
}

export interface DrillState {
  phase: 'idle' | 'playing' | 'settled';
  scenarioId: string;
  currentNodeIndex: number;
  /** 当前节点连续停留（defensive 未推进）的次数 */
  stayCount: number;
  /** 用户选择的最大对话轮数（0 = 跟随场景 node 数） */
  maxTurns: number;
  turns: TurnRecord[];
  scammerStream: string;
  metrics: DrillMetrics | null;
  snapshot: DrillSnapshot | null;
  /** 开始前配置 */
  blind?: boolean;
  personaId?: string;
  learnerId?: string;
}

export interface TurnResult {
  scammerReply: string;
  detections: Detection[];
  nextNodeIndex: number;
  isTerminal: boolean;
  intent: UserIntent;
  defense?: {
    kind: string;
    label: string;
    quality: number;
    feedback: string;
  };
  stage?: string;
}

export type TurnEvent =
  | { type: 'scammer_chunk'; text: string }
  | { type: 'scammer_done'; text: string }
  | { type: 'detections'; items: Detection[] }
  | { type: 'turn_state'; partial: Partial<DrillState> }
  | { type: 'error'; message: string };
