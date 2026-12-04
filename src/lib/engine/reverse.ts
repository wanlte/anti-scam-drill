import type { Detection, SignalId } from '@/lib/types';
import { detectByRules } from '@/lib/detect/rules';
import { SIGNAL_MAP, ASSET_LAYER_IDS } from '@/data/signals';

// 反转挑战：用户当骗子，AI 当普通人。
// 同构：纯函数，无 Node API。

export type ReactionTier = 'normal' | 'hesitate' | 'verify' | 'hangup';

export interface ReverseTurnResult {
  signalScore: number;             // 诈骗显著度分 0–10+
  reactionTier: ReactionTier;       // 反应档位
  triggeredSignals: SignalId[];     // 命中的信号集合
  aiResponse: string;               // AI 普通人的具体回应（从句库选）
  aiSummary: string;                // 防守视角反馈（硬编码模板拼装）
  assetLayerHit: boolean;           // 是否命中资产层
}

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

// 档位判定阈值（含资产层叠加）
function tierFromScore(score: number, assetHit: boolean): ReactionTier {
  const effective = assetHit ? score + 1.5 : score; // 资产层任何命中都加权重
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
