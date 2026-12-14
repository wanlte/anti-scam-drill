// 场景 → 真实介质映射。
//
// 为什么要单独建这个文件：
// 场景数据（src/data/scenarios.ts）描述"骗子说什么"，
// 介质映射描述"这段话出现在哪"——微信私聊、群聊、短信、来电、二手平台私信、伪造 App。
// 两者不该混在一起：同一套话术可以在不同介质出现，
// 而介质决定界面长什么样、用户会以什么心态读这段话。
//
// 真实感的关键：诈骗发生在哪儿，界面就该是哪儿。
// 让用户在一个网页聊天框里"被诈骗"，他永远知道自己在做练习题。

import type { ChannelConfig } from './types';
import { getDefaultPersona } from '@/data/personas';

/**
 * 每个场景的介质。
 *
 * 分配依据是真实高发案件里这类骗术的主要接触渠道，不是随便挑的：
 * - 导师/客服/网恋/招聘 → 微信私聊（熟人关系或长期沟通）
 * - 刷单 → 微信群（群里有托儿刷"已到账"，社会认同才成立）
 * - 门票/游戏账号 → 二手交易平台私信（先站内后脱离平台）
 * - 航班/助学金/校园贷/勒索 → 短信（先用一个"官方通知"把人拉进来）
 * - 公检法/AI 拟声 → 来电（声音的压迫感是这类骗术的核心）
 * - 内部投资 → 伪造 App（收益曲线是 lure 本身）
 */
const CHANNELS: Record<string, ChannelConfig> = {
  'advisor-emergency': {
    kind: 'wechat_dm',
    title: '陈老师',
    subtitle: '',
    avatar: '👨‍🏫',
  },
  'platform-refund': {
    kind: 'wechat_dm',
    title: '客服小李',
    subtitle: '',
    avatar: '🎧',
  },
  'brushing-rebate': {
    kind: 'wechat_group',
    title: '兼职接单群 (23)',
    subtitle: '23 人',
    avatar: '💰',
    groupMembers: [
      { name: '玲玲', avatar: '💅' },
      { name: '小鱼儿', avatar: '🐟', isShill: true },
      { name: '勇往直前', avatar: '💪', isShill: true },
      { name: '阿静', avatar: '🌸', isShill: true },
    ],
  },
  'concert-ticket': {
    kind: 'marketplace',
    title: '阿凯',
    subtitle: '已实名认证 · 信用极好',
    avatar: '🎫',
    appName: '闲鱼',
  },
  'fake-investment': {
    kind: 'fake_app',
    title: '资产中心',
    subtitle: '',
    appName: '盛达财富',
    appTheme: '#1a1a1a',
  },
  'police-impersonation': {
    kind: 'incoming_call',
    title: '+86 010-8911 2046',
    subtitle: ' suspected spam · 北京',
    callState: 'ringing',
  },
  'campus-loan': {
    kind: 'sms',
    title: '1069 0088 6120',
    subtitle: '短信',
  },
  'romance-scam': {
    kind: 'wechat_dm',
    title: '阿妍',
    subtitle: '',
    avatar: '🌙',
  },
  'game-trade': {
    kind: 'marketplace',
    title: '阿凯',
    subtitle: '已实名认证 · 交易 47 次',
    avatar: '🎮',
    appName: '闲鱼',
  },
  'flight-cancel': {
    kind: 'sms',
    title: '95583',
    subtitle: '短信',
  },
  'fake-job': {
    kind: 'wechat_dm',
    title: '白老师',
    subtitle: '',
    avatar: '🧾',
  },
  sextortion: {
    kind: 'sms',
    title: '+85 1723 8840',
    subtitle: '未知号码',
  },
  'ai-voice': {
    kind: 'incoming_call',
    title: '家里人',
    subtitle: '',
    avatar: '📞',
    callState: 'ringing',
  },
  scholarship: {
    kind: 'sms',
    title: '学校资助中心',
    subtitle: '短信',
  },
};

/** 取场景的介质配置；未登记的场景回退到微信私聊，保证新场景加进来不会白屏 */
export function getChannelConfig(scenarioId: string): ChannelConfig {
  const found = CHANNELS[scenarioId];
  if (found) return found;

  // 回退时用场景默认画像，避免顶栏显示"对方"却配一个不相关的头像
  const persona = getDefaultPersona(scenarioId);
  return {
    kind: 'wechat_dm',
    title: persona.name,
    avatar: persona.avatar,
  };
}

/** 这个介质是否有"输入消息"的底栏。来电界面没有 */
export function hasComposer(config: ChannelConfig): boolean {
  return config.kind !== 'incoming_call';
}

/** 攻击者是否靠"声音"施压。来电界面要据此显示听筒提示 */
export function isVoiceChannel(config: ChannelConfig): boolean {
  return config.kind === 'incoming_call';
}
