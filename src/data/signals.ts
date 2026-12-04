import type { RiskSignal, SignalId } from '@/lib/types';

// 10 条风险信号：情绪层 7 条 + 资产层 3 条。
// 内容来自 docs/content/signals.md，编码为强类型数据。
// severity: 1=弱 2=中 3=致命。资产层任何一条命中即亮红灯。

export const SIGNALS: readonly RiskSignal[] = [
  // —— 情绪层 ——
  {
    id: 'urgency',
    label: '制造紧迫感',
    layer: 'emotional',
    severity: 2,
    plainMeaning: '它在催你。因为催了你就没时间停下来想。',
    correctAction: '越有人催你，越要停下来。给自己 10 秒，想清楚这件事真的只有现在能做吗。',
    theorySource: 'Cialdini《影响力》稀缺原则与损失厌恶；保护动机理论（Rogers, 1975）中的应对效能阻断',
  },
  {
    id: 'emotional',
    label: '情感绑架',
    layer: 'emotional',
    severity: 2,
    plainMeaning: '它在走情感路线，绕过你的理性。',
    correctAction: '任何涉及钱和情感的请求，先挂断。事后冷静下来再决定。',
    theorySource: 'Cialdini《影响力》喜好原则；情感启发式（Affect Heuristic, Slovic 等）',
  },
  {
    id: 'authority',
    label: '冒用权威身份',
    layer: 'emotional',
    severity: 3,
    plainMeaning: '它借了个身份，让你不好意思怀疑。',
    correctAction: '挂断，用你自己知道的官方渠道（App 客服入口、公开固定电话）回拨核实。',
    theorySource: 'Cialdini《影响力》权威原则；公安部高发类型：冒充公检法、冒充熟人领导',
  },
  {
    id: 'reward_promise',
    label: '承诺高额回报',
    layer: 'emotional',
    severity: 2,
    plainMeaning: '它在说"稳赚不赔"。',
    correctAction: '没有稳赚不赔的事。凡是同时出现"高回报"和"没风险"这两个词的，一律当诈骗处理。',
    theorySource: 'Cialdini《影响力》互惠与承诺一致原则；金融监管对"保本保收益"承诺的明令禁止',
  },
  {
    id: 'refund_bait',
    label: '退款/理赔诱导',
    layer: 'emotional',
    severity: 2,
    plainMeaning: '它在提退款，这是最常见的入口话术。',
    correctAction: '任何退款只在官方 App 里走。官方渠道不需要你额外操作"安全账户"或"验证通道"。',
    theorySource: 'Cialdini 互惠原则；公安部 2026.06.12 发布会高发类型：冒充电商物流客服',
  },
  {
    id: 'channel_switch',
    label: '跳出官方渠道',
    layer: 'emotional',
    severity: 2,
    plainMeaning: '它要把你带到一个你看不到的地方。',
    correctAction: '只在官方 App 和官方公开电话里说话。',
    theorySource: '去平台化的监管规避结构；公安部高发类型：虚假购物服务、二手交易诈骗',
  },
  {
    id: 'secrecy',
    label: '要求保密隔离',
    layer: 'emotional',
    severity: 3,
    plainMeaning: '它让你别告诉别人，要切断你找人的可能。',
    correctAction: '凡是要求"别告诉其他人""就我们俩知道"的事，必须先告诉一个你信得过的人。',
    theorySource: 'Cialdini 承诺一致原则；社会支持系统隔离手法，阻断受害者的外部核实渠道',
  },

  // —— 资产层（致命级，命中即亮红灯）——
  {
    id: 'fund_transfer',
    label: '引导资金转移',
    layer: 'asset',
    severity: 3,
    plainMeaning: '它在让你转钱。钱一旦出去就回不来了。',
    correctAction: '不向陌生的个人账户转账。凡是涉及转账的请求，先找一个人核实。',
    theorySource: '保护动机理论（PMT, Rogers 1975）；公安部十大高发类型共有的资金归集环节',
  },
  {
    id: 'otp_or_remote',
    label: '索要验证码/屏幕共享',
    layer: 'asset',
    severity: 3,
    plainMeaning: '它在要验证码或让你共享屏幕。这等于交出你的账户控制权。',
    correctAction: '验证码谁要都不给。无论它说自己是谁、要做什么、多急。屏幕共享同理——不要让陌生人操作你的电脑。',
    theorySource: '公安部资金层诈骗手法：远程操控与验证码骗取；PMT 反应效能训练',
  },
  {
    id: 'info_harvest',
    label: '套取敏感信息',
    layer: 'asset',
    severity: 3,
    plainMeaning: '它在拼你的拼图——这些信息凑起来就能用。',
    correctAction: '敏感信息只在官方 App 里填，不在聊天框、临时表单、私人链接里填。',
    theorySource: '《个人信息保护法》敏感个人信息定义；公安部信息层诈骗手法：信息拼图与撞库',
  },
] as const;

export const SIGNAL_MAP: Record<SignalId, RiskSignal> = Object.fromEntries(
  SIGNALS.map(s => [s.id, s]),
) as Record<SignalId, RiskSignal>;

export const ASSET_LAYER_IDS: readonly SignalId[] = SIGNALS
  .filter(s => s.layer === 'asset')
  .map(s => s.id); // 预期 3 条：fund_transfer, otp_or_remote, info_harvest

export const EMOTIONAL_LAYER_IDS: readonly SignalId[] = SIGNALS
  .filter(s => s.layer === 'emotional')
  .map(s => s.id); // 预期 7 条

// SignalId 的联合类型从 SIGNALS 运行时推导，避免手动写的重复
export type SignalIdUnion = (typeof SIGNALS)[number]['id'];
