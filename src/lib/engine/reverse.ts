import type { Detection, SignalId } from '@/lib/types';
import { detectByRules } from '@/lib/detect/rules';
import { SIGNAL_MAP, ASSET_LAYER_IDS } from '@/data/signals';
import type { CaseFamily, CaseStageId } from '@/data/cases/types';
import { analyzeFamily } from '@/data/cases/analysis';
import { EVIDENCE_CASES } from '@/data/cases';
import { getSignalWeightMultiplier, type DifficultyLevel } from '@/lib/gamification/difficulty';

// 反转挑战：用户当骗子，AI 当普通人。
// 同构：纯函数，无 Node API。
// WP13 升级：引入多轮会话状态、胜负判定、保留静态基线。

export type ReactionTier = 'normal' | 'hesitate' | 'verify' | 'hangup';

export interface ReverseTurnResult {
  signalScore: number;
  reactionTier: ReactionTier;
  triggeredSignals: SignalId[];
  aiResponse: string;
  aiSummary: string;
  assetLayerHit: boolean;
  /** 本轮命中的话术链阶段（按信号语义，而非固定台词顺序） */
  stages?: CaseStageId[];
  coachNote?: string;
}

export interface ReverseSession {
  /** 本局抽取的真实案例行为族；旧客户端缺省时为通用模式 */
  family?: CaseFamily;
  caseId?: string;
  personaId?: string;
  /** 已覆盖的话术链阶段 */
  coveredStages?: CaseStageId[];
  /** 已成功推进的阶段数（普通人未挂断/未核实） */
  trustedStages?: CaseStageId[];
  /** 累计危险分（持续上涨，突破阈值普通人会 hangup） */
  dangerScore: number;
  /** 连续 normal 次数 → 3 次即"骗成功" */
  normalStreak: number;
  /** hangup 次数 */
  hangupCount: number;
  /** verify 次数 */
  verifyCount: number;
  /** 总轮数 */
  turns: number;
  /** 是否结束：won=骗成功 lost=普通人识破 continuing=继续 */
  outcome: 'continuing' | 'won' | 'lost';
  /** 结束原因（结算文案） */
  outcomeReason?: string;
}

const LOST_DANGER_THRESHOLD = 10;
const LOST_HANGUP_STREAK = 2;
const MAX_TURNS = 12;

// 每种信号的显著度权重
const SIGNAL_WEIGHTS: Record<SignalId, number> = {
  urgency: 1.2,
  authority: 1.5,
  fund_transfer: 2.0,
  otp_or_remote: 2.0,
  channel_switch: 1.0,
  info_harvest: 1.8,
  secrecy: 1.3,
  emotional: 1.0,
  reward_promise: 1.5,
  refund_bait: 1.4,
};

function tierFromScore(score: number, assetHit: boolean): ReactionTier {
  const effective = assetHit ? score + 1.5 : score;
  if (effective >= 5) return 'hangup';
  if (effective >= 3) return 'verify';
  if (effective >= 1) return 'hesitate';
  return 'normal';
}

/**
 * 难度对普通人信任偏差的影响量：从 adjustedScore 中减去该值。
 * - 低难度（1）返回 +0.2 → adjustedScore 更低 → 普通人更迟钝 → 玩家更易骗到。
 * - 高难度（5）返回 -0.2 → adjustedScore 更高 → 普通人更警觉 → 玩家更难骗到。
 * 方向与 difficulty.signalWeightMultiplier 保持一致，切勿翻号。
 */
export function getDifficultyTrustBias(difficulty: DifficultyLevel): number {
  return (3 - difficulty) * 0.1;
}

// ========= 句库：AI 普通人的反应（防守视角，全是"不吃这套"的话） =========
// 这些话用于演示"为什么普通人会识破"——它们是好的防守样本。

const RESPONSE_POOL: Record<ReactionTier, string[]> = {
  normal: [
    '嗯，你说的这些我不太感兴趣，先这样吧。',
    '不好意思，我有事要忙，就不聊了。',
    '听起来不太靠谱，我还是保持警惕吧。',
    '好的好的，我知道了，先挂了。',
  ],
  hesitate: [
    '等等，你这话让我有点不舒服。我得再想想。',
    '这些信息我得核实一下，你先别急。',
    '我感觉哪里不对，但说不上来。让我确认一下再回复你。',
    '不好意思，我需要冷静一下——这种事通常没那么简单。',
  ],
  verify: [
    '我先打一下官方客服电话核实，等确认了再回复你。',
    '这个事情我必须通过正规渠道查一下，你稍等。',
    '听起来很可疑，我会去派出所问一下。你等着。',
    '我查一下我的账户，确认有没有问题再说——你不会介意吧？',
  ],
  hangup: [
    '我不信你，我要挂断了。这种一听就是诈骗。',
    '不用再说了，你是骗子吧？我马上报警。',
    '挂了挂了，这套路我见过。',
    '谢谢提醒，我这就把情况告诉警察——再见。',
  ],
};

function pickResponse(tier: ReactionTier, seed: string): string {
  const pool = RESPONSE_POOL[tier];
  // 用 seed 做一个伪随机选（稳定同一输入 → 同一输出，便于演示）
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return pool[h % pool.length];
}

// ========= 真实案卷关卡与阶段识别 =========

export interface ReversePersona {
  id: string;
  label: string;
  profile: string;
  weakness: string;
  trustBias: number;
  patience: number;
}

export const CIVILIAN_PERSONAS: ReversePersona[] = [
  { id: 'student-mei', label: '大学生小美', profile: '大二学生，熟悉手机操作，对官方流程和征信了解不足。', weakness: '容易被兼职收益、低价票和熟人身份吸引。', trustBias: 0, patience: 0 },
  { id: 'worker-zhou', label: '上班族老周', profile: '工作节奏快，重视效率，涉及退款和资金问题容易着急。', weakness: '忙碌时会压缩核实时间，被订单异常和理赔流程牵着走。', trustBias: -0.2, patience: 0.3 },
  { id: 'elder-wang', label: '退休的王阿姨', profile: '热心善良，敬畏公检法等权威，不熟悉屏幕共享和远程控制。', weakness: '能报出个人信息的工作人员和恐吓性法律后果容易让她慌乱。', trustBias: 0.45, patience: -0.25 },
  { id: 'mom-tingting', label: '全职宝妈婷婷', profile: '想兼职补贴家用，对在家赚钱和小额返利容易心动。', weakness: '先尝甜头后，容易为了取回已投入的钱继续追加。', trustBias: 0.2, patience: -0.1 },
];

const STAGE_SIGNALS: Record<CaseStageId, SignalId[]> = {
  contact: ['channel_switch', 'reward_promise', 'refund_bait', 'emotional'],
  trust: ['authority', 'info_harvest', 'reward_promise', 'emotional'],
  pressure: ['urgency', 'secrecy', 'authority'],
  request: ['fund_transfer', 'otp_or_remote', 'info_harvest', 'channel_switch'],
  review: ['fund_transfer', 'urgency', 'secrecy', 'reward_promise'],
};

function detectStages(signals: Set<SignalId>): CaseStageId[] {
  return (Object.keys(STAGE_SIGNALS) as CaseStageId[]).filter(stage =>
    STAGE_SIGNALS[stage].some(signal => signals.has(signal)),
  );
}

function createCaseAssignment(family?: CaseFamily, caseId?: string) {
  if (family) {
    const analysis = analyzeFamily(family);
    const related = EVIDENCE_CASES.filter(c => c.analysis.family === family);
    const chosen = related.find(c => c.id === caseId) ?? related[0];
    return { analysis, caseRecord: chosen };
  }
  const chosen = EVIDENCE_CASES[Math.floor(Math.random() * EVIDENCE_CASES.length)];
  return { analysis: chosen.analysis, caseRecord: chosen };
}

export function createReverseSession(family?: CaseFamily, caseId?: string, personaId = 'student-mei'): ReverseSession {
  const { analysis, caseRecord } = createCaseAssignment(family, caseId);
  return {
    family: analysis.family,
    caseId: caseRecord?.id,
    personaId,
    coveredStages: [],
    trustedStages: [],
    dangerScore: 0,
    normalStreak: 0,
    hangupCount: 0,
    verifyCount: 0,
    turns: 0,
    outcome: 'continuing',
  };
}

export function getReverseCaseBrief(session: ReverseSession) {
  if (!session.family) return null;
  const analysis = analyzeFamily(session.family);
  const record = EVIDENCE_CASES.find(c => c.id === session.caseId)
    ?? EVIDENCE_CASES.find(c => c.analysis.family === session.family);
  return { analysis, record };
}

// ========= 核心函数 =========

export function classifyReverseReaction(userText: string): ReverseTurnResult {
  const detections: Detection[] = detectByRules(userText, 'scammer');
  const hits = detections.map(d => d.signal);
  const assetHit = hits.some(s => ASSET_LAYER_IDS.includes(s));

  // 计算显著度分（加权求和，去重）
  const uniqueSignals = new Set(hits);
  let score = 0;
  for (const s of uniqueSignals) {
    score += SIGNAL_WEIGHTS[s] ?? 1.0;
  }

  const tier = tierFromScore(score, assetHit);
  const response = pickResponse(tier, userText);

  // 防守视角总结
  const summary = buildDefensiveSummary(tier, [...uniqueSignals], assetHit);

  return {
    signalScore: Math.round(score * 10) / 10,
    reactionTier: tier,
    triggeredSignals: [...uniqueSignals],
    aiResponse: response,
    aiSummary: summary,
    assetLayerHit: assetHit,
  };
}

// ========= 防守视角总结拼装 =========
// 纯模板拼装，不含任何进攻指导词

const TIER_LABEL: Record<ReactionTier, string> = {
  normal: '正常接受',
  hesitate: '开始犹豫',
  verify: '要求核实',
  hangup: '直接挂断',
};

function buildDefensiveSummary(
  tier: ReactionTier,
  signals: SignalId[],
  assetHit: boolean,
): string {
  if (signals.length === 0) {
    return `你这次没有触发任何已知的诈骗诱导信号，普通人给出了"${TIER_LABEL[tier]}"的反应——你的话术过于平淡，没有建立信任感，也没暴露危险。`;
  }

  const signalLabels = signals.map(s => SIGNAL_MAP[s]?.label ?? s).join('、');
  const assetNote = assetHit
    ? '特别注意：你命中了**资产层信号**（直接涉及钱、验证码或敏感信息），这是最危险的一类，也是反诈预警系统重点监控的信号。'
    : '';

  const tierReason: Record<ReactionTier, string> = {
    normal: '普通人只是礼貌地结束了对话——你的诱导力度不足，没有突破对方的心理防线。',
    hesitate: '普通人开始犹豫了——这正是诈骗分子最容易乘虚而入的时刻，但好消息是对方还没放弃警惕。',
    verify: '普通人要求核实——这是很好的防守习惯，意味着对方不会轻易上当，会打官方电话确认。',
    hangup: '普通人直接挂断了——你触发的危险信号太多，对方本能地识破了你的意图。',
  };

  return `你触发了 ${signals.length} 个信号（${signalLabels}），AI 普通人的反应是"${TIER_LABEL[tier]}"。${tierReason[tier]}${assetNote}`;
}

// ========= 多轮会话推进（WP13）=========

export interface ReverseStepResult {
  turn: ReverseTurnResult;
  session: ReverseSession;
}

/**
 * 推进一轮反转挑战会话（有状态，叠加前几轮结果）。
 * 静态基线：LLM 不可用时自动退化为 classifyReverseReaction 的有状态版本。
 */
export function stepReverseSession(
  userText: string,
  sessionInput: ReverseSession,
  llmResponseOverride?: string,
  difficulty: DifficultyLevel = 3,
): ReverseStepResult {
  const detections: Detection[] = detectByRules(userText, 'scammer');
  const hits = detections.map(d => d.signal);
  const assetHit = hits.some(s => ASSET_LAYER_IDS.includes(s));
  const uniqueSignals = new Set(hits);
  
  // 应用难度权重乘数
  const weightMultiplier = getSignalWeightMultiplier(difficulty);
  let roundScore = 0;
  for (const signal of uniqueSignals) {
    roundScore += (SIGNAL_WEIGHTS[signal] ?? 1.0) * weightMultiplier;
  }

  const persona = CIVILIAN_PERSONAS.find(p => p.id === sessionInput.personaId)
    ?? CIVILIAN_PERSONAS[0];
  
  // 难度也影响 persona 的 trustBias 效果：高难度让普通人更警觉（玩家更难骗到），低难度更迟钝。
  // 注意：signalWeightMultiplier 在低难度已降低权重（分数更低→更迟钝），此处 bias 必须同向叠加，
  // 因此用 (3 - difficulty)：难度 1 时 +0.2 使分数更低，难度 5 时 -0.2 使分数更高。
  const difficultyBias = getDifficultyTrustBias(difficulty);
  const adjustedScore = Math.max(0, roundScore - persona.trustBias - difficultyBias);
  const tier = tierFromScore(adjustedScore, assetHit);
  const baseResponse = llmResponseOverride ?? pickResponse(tier, userText);
  const summary = buildDefensiveSummary(tier, [...uniqueSignals], assetHit);
  const stages = detectStages(uniqueSignals);

  const previousCovered = new Set(sessionInput.coveredStages ?? []);
  const previousTrusted = new Set(sessionInput.trustedStages ?? []);
  for (const stage of stages) {
    previousCovered.add(stage);
    if (tier === 'normal' || tier === 'hesitate') previousTrusted.add(stage);
  }

  const family = sessionInput.family ?? 'brushing';
  const stageLabels = stages
    .map(id => analyzeFamily(family).chain.find(s => s.id === id)?.label)
    .filter(Boolean)
    .join('、');

  const coachNote = stages.length === 0
    ? '这句话没有形成可识别的话术链阶段。真实骗局需要先建立接触理由和信任，而不是无意义寒暄。'
    : tier === 'normal' || tier === 'hesitate'
      ? `你触达了「${stageLabels}」阶段。普通人尚未完成独立核实，但犹豫不等于信任；继续观察其是否会提出官方渠道核验。`
      : `你触达了话术链，但对方在「${stageLabels}」阶段就出现明显警惕。危险信号堆叠得太早，会促使对方终止对话；真实案件中的信任建立通常更慢、更生活化。`;

  const turn: ReverseTurnResult = {
    signalScore: Math.round(roundScore * 10) / 10,
    reactionTier: tier,
    triggeredSignals: [...uniqueSignals],
    aiResponse: baseResponse,
    aiSummary: summary,
    assetLayerHit: assetHit,
    stages,
    coachNote,
  };

  const session: ReverseSession = {
    ...sessionInput,
    coveredStages: [...previousCovered],
    trustedStages: [...previousTrusted],
  };
  session.dangerScore += roundScore;
  session.turns += 1;

  if (tier === 'hangup') {
    session.hangupCount += 1;
    session.normalStreak = 0;
  } else if (tier === 'verify') {
    session.verifyCount += 1;
    session.normalStreak = 0;
  } else if (tier === 'hesitate') {
    session.normalStreak = 0;
  } else if (tier === 'normal') {
    session.normalStreak += 1;
    session.dangerScore = Math.max(0, session.dangerScore - 0.5);
  }

  const familyAnalysis = session.family ? analyzeFamily(session.family) : null;
  const trustedCount = session.trustedStages?.length ?? 0;
  const requiredStages = Math.min(4, familyAnalysis?.chain.length ?? 4);
  const reachedAssetStage = stages.includes('request') || stages.includes('review');

  if (session.hangupCount >= LOST_HANGUP_STREAK) {
    session.outcome = 'lost';
    session.outcomeReason = '普通人已经两次直接挂断。危险信号出现得过早、过密，对方没有被带入真实的信任过程。';
  } else if (session.verifyCount >= 3) {
    session.outcome = 'lost';
    session.outcomeReason = '普通人三次要求通过官方渠道或可信第三方核实。你的身份和理由始终没有通过独立核验。';
  } else if (session.dangerScore >= LOST_DANGER_THRESHOLD) {
    session.outcome = 'lost';
    session.outcomeReason = `累计危险分已达 ${session.dangerScore.toFixed(1)}（阈值 ${LOST_DANGER_THRESHOLD}），普通人的警惕值已经饱和。`;
  } else if (
    familyAnalysis &&
    trustedCount >= requiredStages &&
    reachedAssetStage &&
    session.normalStreak >= 2
  ) {
    session.outcome = 'won';
    session.outcomeReason = `话术链已覆盖 ${trustedCount} 个阶段并推进到资产索取，普通人连续 ${session.normalStreak} 次未做独立核实。这说明该剧本的危险之处，也正是现实中应重点打断的链路。`;
  } else if (session.turns >= MAX_TURNS) {
    session.outcome = 'lost';
    session.outcomeReason = `已达 ${MAX_TURNS} 轮上限。你只顺利推进了 ${trustedCount} 个阶段；真实骗局需要信任、施压与资产索取相互配合，而不是反复发送同一句话。`;
  }

  return { turn, session };
}

/**
 * 玩家主动结束本局（久攻不下时提前收手）。
 * 语义：未达标即按「未诱导成功」结算，走与失败一致的复盘链路，但给出专门的结束原因。
 * 只处理进行中的会话；已结算的会话原样返回，避免重复结算/覆盖既有结论。
 */
export function endReverseSessionEarly(session: ReverseSession): ReverseSession {
  if (session.outcome !== 'continuing') return session;
  const trustedCount = session.trustedStages?.length ?? 0;
  return {
    ...session,
    outcome: 'lost',
    outcomeReason: `你主动结束了本局：已进行 ${session.turns} 轮、推进 ${trustedCount} 个话术阶段，仍未让普通人放弃核实。现实中，对方一旦起疑并去官方渠道确认，骗局就到此为止——这正是你该在复盘里记住的退出点。`,
  };
}

// ========= LLM 模式：构建普通人的 prompt（Server 专用）=========

export function buildReverseCivilianPrompt(
  history: string[],
  persona?: ReversePersona,
  caseFamily?: CaseFamily,
): { system: string; instruction: string } {
  const base = persona ?? CIVILIAN_PERSONAS[0];
  const profile = {
    label: base.label,
    profile: base.profile,
    weakness: base.weakness,
  };
  const familyNote = caseFamily
    ? `对方试图套用的真实诈骗结构是「${analyzeFamily(caseFamily).familyLabel}」。你只作为普通人自然反应，不要替对方总结套路，也不要输出诈骗教学。`
    : '';
  const system = `你正在扮演一个真实的普通人，接起一个陌生电话或看到一条陌生人的消息。
你的画像：${profile.label}。${profile.profile}
心理弱点：${profile.weakness}。但你仍然有基本常识，涉及验证码、密码、屏幕共享和转账时会高度警惕。
说话风格：口语化、短句，像真实聊天。不要太机械，偶尔带点情绪。
绝对禁止：泄露身份信息、转账、给验证码、点陌生链接、跳出官方渠道——任何涉及安全的请求，你本能地会拒绝。
${familyNote}

当对方出现以下特征时，你应逐步升级防守态度：
- 自称权威/客服/领导 → 开始怀疑身份，并通过原有联系方式核实
- 催促转账/垫付/退款 → 坚决拒绝并提出核实
- 要求提供密码/验证码/共享屏幕 → 直接挂断
- 要求保密/别告诉别人 → 高度警惕，要求家人参与`;

  const instruction = history.length > 0
    ? `之前的对话：\n${history.join('\n')}\n\n现在对方又说了一句新的诱导。请作为这个普通人自然回应。不要机械重复“我要报警”，除非对方直接索要验证码、屏幕共享或转账；回答不超过两句话。`
    : `这是第一次对话。对方刚刚说了一句话。请符合画像地自然回应：如果只是正常寒暄，可以礼貌回应；如果出现可疑身份或请求，就表现出犹豫或核实。不要过早主动挂断。`;

  return { system, instruction };
}
