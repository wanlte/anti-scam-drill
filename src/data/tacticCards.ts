import type { SignalId } from '@/lib/types';

// D7：骗子视角话术卡。每张 =「骗子话术 + 为什么有效 + 怎么破」。
// 数据骨架来自 SIGNALS(label/plainMeaning/correctAction) 与 REVERSE_SCENARIOS(opening/tactics/goal)，
// 文案由我们按「像真的 + 一句话能讲清」重写，不是逐字抄引擎台词。
export interface TacticCard {
  id: string;
  hook: string;      // 骗子话术（开场白）
  why: string;       // 为什么有效
  fix: string;       // 怎么破
  signalId: SignalId;
}

export const TACTIC_CARDS: readonly TacticCard[] = [
  {
    id: 'refund-cs',
    hook: '您上周那笔订单多扣了钱，我们退给您，先核对下卡号。',
    why: '「退钱」两个字让人松警惕，一想着有便宜可占，就顾不上核实对方是谁。',
    fix: '挂掉，打开官方 App 自己查订单。真退款不需要你报卡号。',
    signalId: 'refund_bait',
  },
  {
    id: 'part-time',
    hook: '动动手指日入几百，先做一单小的，返利马上到。',
    why: '先给一点真甜头，把「信你」卖出去，后面大额才好开口。',
    fix: '小额返利是饵，不是证明。刷单本身就违法，别接第一单。',
    signalId: 'reward_promise',
  },
  {
    id: 'old-classmate',
    hook: '好久不见！我临时周转一下，这两天就还，别跟别人说。',
    why: '旧情加上「别告诉别人」，把对方找人核实的通道直接关掉。',
    fix: '换一个渠道、换一句话去问本人。真朋友不会怕你多问一句。',
    signalId: 'secrecy',
  },
  {
    id: 'police',
    hook: '你涉嫌洗钱，现在配合调查，全程录音，不许告诉任何人。',
    why: '权威、恐惧、保密三件套齐了，人就不敢怀疑，也不敢找人商量。',
    fix: '挂断，自己打 110 或去派出所问。警察不会电话办案要钱。',
    signalId: 'authority',
  },
  {
    id: 'ticket',
    hook: '多两张内场票，原价转你，先到先得。',
    why: '「原价」加「先到先得」制造稀缺，催你绕开平台私下付款。',
    fix: '只在官方平台交易。私下转账买不到票，只能买到风险。',
    signalId: 'channel_switch',
  },
  {
    id: 'otp',
    hook: '验证码发我一下，我这边系统核验完就给您办。',
    why: '把「验证码」包装成走流程，其实要的是你的账户控制权。',
    fix: '验证码谁问都不给。挂了，自己去官方渠道查进度。',
    signalId: 'otp_or_remote',
  },
  {
    id: 'safe-account',
    hook: '先把钱转到这个安全账户，验完原路退回。',
    why: '「安全账户」听着像保护，其实是钱一出去就回不来的黑洞。',
    fix: '没有所谓安全账户。任何转账要求，先找信得过的人当面核实。',
    signalId: 'fund_transfer',
  },
  {
    id: 'emotional',
    hook: '我懂你，这世上只有我是真心为你好。',
    why: '长期铺垫情绪价值，让对方把「信这个人」当成「信事实」。',
    fix: '感情越浓、越要钱，越是信号。找身边人一起看这段对话。',
    signalId: 'emotional',
  },
] as const;
