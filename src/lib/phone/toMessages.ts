// 把演练的对话记录翻译成"手机里的一条条消息"。
//
// 为什么要这一层：
// 演练 store 存的是 TurnRecord（userText / scammerReply / detections），
// 那是业务数据结构；手机界面要的是 PhoneMessage（谁发的 / 什么类型 / 什么时候）。
// 中间这层负责把"一句骗子台词"变成"一条微信消息"，
// 并根据话里的内容决定要不要配一张伪造截图、一条语音、一个转账卡片。
//
// 核心设计：道具是从话里"读"出来的，不是场景配置里写死的。
// 骗子说"我把转账截图发你"，界面上就该真的出现一张转账截图——
// 让用户在对话里看到证据，才是这个演练比"读案例"强的地方。

import type { PhoneMessage, MessagePayload, ImageAsset } from './types';
import type { TurnRecord } from '@/lib/types';
import type { ChannelKind } from './types';

/** 时间戳基准：固定值而非 Date.now()，避免 SSR/CSR 水合不一致 */
const BASE_TIME = new Date('2026-01-01T09:41:00').getTime();

/**
 * 从骗子台词里判断该配什么道具。
 *
 * 只配"话里真的提到的"，不凭空塞截图：
 * 用户说"把截图发我看看"，骗子下一句说"你看"，这时配一张转账成功截图——
 * 这是真实骗子建立信任的核心动作，文字描述没有视觉冲击力。
 */
function pickAsset(text: string): ImageAsset | null {
  // 转账/垫付相关 → 伪造的转账成功截图
  if (/(转账|打款|汇过去|已付|垫付|先转|定金)/.test(text)) return 'transfer_receipt';
  // 公检法 → 警官证
  if (/(警官证|警察|刑侦|公安局|经侦)/.test(text)) return 'police_badge';
  // 客服工号 → 工牌
  if (/(工号|工牌|我的编号|客服编号)/.test(text)) return 'staff_card';
  // 投资收益 → 收益曲线
  if (/(收益|赚了|涨了|回报率|盈利)/.test(text)) return 'profit_chart';
  // 订单退款 → 订单详情
  if (/(订单|退款|物流|快递|商品)/.test(text)) return 'order_detail';
  // 群聊晒单 → 聊天截图（"别人也到账了"）
  if (/(别人都|好多人|大家都|已经到账|晒单)/.test(text)) return 'chat_screenshot';
  // 加好友/扫码 → 二维码
  if (/(扫码|二维码|加我好友|下载)/.test(text)) return 'qr_code';
  return null;
}

/**
 * 判断是否该把一句话渲染成语音条。
 *
 * 真实骗子在建立信任阶段爱发语音：语音显得更"真人"，
 * 且不像文字那样可以逐字截图取证。但不是所有话都适合——
 * 涉及具体金额、账号的话一定用文字，因为语音里报数字不自然。
 */
function shouldBeVoice(text: string, turnIndex: number): boolean {
  // 前两轮更容易发语音（套近乎），后面谈正事时转文字
  if (turnIndex > 2) return false;
  // 有金额、编号、链接的必须是文字，方便用户看清
  if (/\d{2,}|元|块|号|http|www/.test(text)) return false;
  // 短句、带语气的才做语音
  return text.length >= 8 && text.length <= 40 && /[哈嗯啊呀呢吧吗，。]/.test(text);
}

/** 把一句骗子台词变成一条或多条消息（长句可能被拆成语音+图片） */
function scammerPayload(text: string, turnIndex: number, kind: ChannelKind): MessagePayload {
  // 来电界面没有气泡，台词作为通话内容由 CallSkin 处理
  if (kind === 'incoming_call') {
    return { kind: 'text', text };
  }

  const asset = pickAsset(text);
  // 群聊里"晒收益"最可信，配图概率高；私聊里只在明确提到时才配
  if (asset && (kind === 'wechat_group' || turnIndex >= 1)) {
    return {
      kind: 'image',
      asset,
      caption: text,
    } as MessagePayload & { caption: string };
  }

  if (shouldBeVoice(text, turnIndex) && (kind === 'wechat_dm' || kind === 'wechat_group')) {
    return {
      kind: 'voice',
      seconds: Math.max(3, Math.round(text.length / 4)),
      transcript: text,
    };
  }

  return { kind: 'text', text };
}

/**
 * 把开场白变成第一条消息。
 *
 * 来电场景特殊：开场白不是气泡，是对方接电话后的第一句话，
 * 仍放进 messages 让 CallSkin 决定怎么显示。
 */
export function openingMessage(text: string, kind: ChannelKind): PhoneMessage {
  return {
    id: 'opening',
    from: 'them',
    payload: { kind: 'text', text },
    at: BASE_TIME,
  };
}

/** 把一轮对话（用户说 + 骗子回）变成两条消息 */
export function turnToMessages(
  turn: TurnRecord,
  kind: ChannelKind,
): PhoneMessage[] {
  const at = BASE_TIME + turn.turnIndex * 60_000;
  const user: PhoneMessage = {
    id: `u-${turn.turnIndex}`,
    from: 'me',
    payload: { kind: 'text', text: turn.userText },
    at,
    read: true,
  };
  const scammer: PhoneMessage = {
    id: `s-${turn.turnIndex}`,
    from: 'them',
    payload: scammerPayload(turn.scammerReply, turn.turnIndex, kind),
    at: at + 5_000,
  };

  return [user, scammer];
}

/** 全部对话转成消息列表，开场白在最前 */
export function buildMessages(
  opening: string,
  turns: TurnRecord[],
  kind: ChannelKind,
): PhoneMessage[] {
  return [
    openingMessage(opening, kind),
    ...turns.flatMap(t => turnToMessages(t, kind)),
  ];
}
