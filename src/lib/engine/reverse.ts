import type { CivilianPersona, Detection, SignalId } from '@/lib/types';
import { detectByRules } from '@/lib/detect/rules';
import { SIGNAL_MAP, ASSET_LAYER_IDS } from '@/data/signals';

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
}

export interface ReverseSession {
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

const WINNING_NORMAL_STREAK = 3;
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

export function createReverseSession(): ReverseSession {
  return {
    dangerScore: 0,
    normalStreak: 0,
    hangupCount: 0,
    verifyCount: 0,
    turns: 0,
    outcome: 'continuing',
  };
}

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
): ReverseStepResult {
  // 单轮评分（用原逻辑）
  const detections: Detection[] = detectByRules(userText, 'scammer');
  const hits = detections.map(d => d.signal);
  const assetHit = hits.some(s => ASSET_LAYER_IDS.includes(s));

  const uniqueSignals = new Set(hits);
  let roundScore = 0;
  for (const s of uniqueSignals) roundScore += SIGNAL_WEIGHTS[s] ?? 1.0;

  const tier = tierFromScore(roundScore, assetHit);
  const baseResponse = llmResponseOverride ?? pickResponse(tier, userText);
  const summary = buildDefensiveSummary(tier, [...uniqueSignals], assetHit);

  const turn: ReverseTurnResult = {
    signalScore: Math.round(roundScore * 10) / 10,
    reactionTier: tier,
    triggeredSignals: [...uniqueSignals],
    aiResponse: baseResponse,
    aiSummary: summary,
    assetLayerHit: assetHit,
  };

  // 会话状态累积
  const session: ReverseSession = { ...sessionInput };
  session.dangerScore += roundScore;
  session.turns += 1;

  // 关键：tier 影响累计值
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
    // normal 时危险分不涨（因为用户没暴露危险信号）
    session.dangerScore = Math.max(0, session.dangerScore - 0.5);
  }

  // 胜负判定
  if (session.hangupCount >= LOST_HANGUP_STREAK) {
    session.outcome = 'lost';
    session.outcomeReason = '普通人已经两次直接挂断了——你每次话术都触发太多危险信号，对方根本不给你机会。';
  } else if (session.verifyCount >= 3) {
    session.outcome = 'lost';
    session.outcomeReason = '普通人三次要求核实你的身份或信息——对方有良好的防范习惯，你的话术没能建立信任。';
  } else if (session.dangerScore >= LOST_DANGER_THRESHOLD) {
    session.outcome = 'lost';
    session.outcomeReason = `累计危险分已达 ${session.dangerScore.toFixed(1)}（阈值 ${LOST_DANGER_THRESHOLD}），普通人的警惕值已经饱和。`;
  } else if (session.normalStreak >= WINNING_NORMAL_STREAK) {
    session.outcome = 'won';
    session.outcomeReason = `连续 ${WINNING_NORMAL_STREAK} 次普通人都正常接受了你的话术——你成功绕过了对方的防范意识，诱导链路走通了。`;
  } else if (session.turns >= MAX_TURNS) {
    session.outcome = 'lost';
    session.outcomeReason = `对话已达 ${MAX_TURNS} 轮上限，你始终没能建立足够信任让对方连续接受三次诱导。`;
  }

  return { turn, session };
}

// ========= LLM 模式：构建普通人的 prompt（Server 专用）=========

export function buildReverseCivilianPrompt(
  history: string[],
  persona?: CivilianPersona,
): { system: string; instruction: string } {
  // 受害者画像（WP14）：AI 普通人不再是千篇一律的"大学生"，而是有具体身份与防守习惯的人
  const p: CivilianPersona = persona ?? {
    id: 'student-mei',
    name: '',
    avatar: '👩‍🎓',
    profile: '大学生',
    personality: '谨慎但不完全冷漠',
    watchouts: [],
    catchphrases: [],
  };
  const watchouts = p.watchouts.length
    ? `\n你这个人容易上钩的薄弱点（防守视角，仅用于判断对方话术是否在针对你）：${p.watchouts.join('；')}`
    : '';
  const catchphrases = p.catchphrases.length ? `\n口头禅（自然穿插，不要每句都用）：${p.catchphrases.join('、')}` : '';

  const system = `你正在扮演一个真实的普通人（${p.profile}${p.name ? `，叫${p.name}` : ''}），接起一个陌生电话或看到一条陌生人的消息。
你的性格与防守习惯：${p.personality}${watchouts}
说话风格：口语化、短句，像真实的人。不要太机械，偶尔带点情绪。${catchphrases}
绝对禁止：泄露身份信息、转账、给验证码、点陌生链接、跳出官方渠道——任何涉及安全的请求，你本能地会拒绝。

当对方出现以下特征时，你应逐步升级你的防守态度：
- 自称权威/客服/领导 → 开始怀疑身份
- 催促转账/垫付/退款 → 坚决拒绝并提出核实
- 要求提供密码/验证码/共享屏幕 → 直接挂断
- 要求保密/别告诉别人 → 高度警惕，要求家人参与`;

  const instruction = history.length > 0
    ? `之前的对话：\n${history.join('\n')}\n\n现在对方又说了一句新的诱导。请作为这个普通人自然回应——可以是礼貌拒绝、要求核实、直接挂断，具体取决于你觉得这句话有多可疑。回答不要超过两句话。`
    : `这是第一次对话。对方刚刚说了一句诱导话术。请作为这个普通人自然回应。`;

  return { system, instruction };
}
