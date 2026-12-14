// 真实介质模拟的核心类型契约。
//
// 为什么需要这层抽象：
// 现有演练是一个网页聊天框（左头像右气泡），它传达的是"客服工单系统"，
// 而真实诈骗发生在微信对话框、短信列表、一个陌生来电里。
// 界面不像那个介质，用户就不会紧张；不紧张，训练测不出真实反应。
//
// 这里定义"诈骗发生在什么介质上"和"消息除了文字还能是什么"，
// 让渲染层可以按介质切换 Skin，而引擎层只关心语义。

/** 诈骗发生的介质。决定用户看到哪一种界面 */
export type ChannelKind =
  /** 微信一对一私聊：导师急事、杀猪盘、冒充熟人 */
  | 'wechat_dm'
  /** 微信群聊：刷单返利，群里有托儿在刷"已到账" */
  | 'wechat_group'
  /** 短信：假贷款、冒充公检法、机票退改签 */
  | 'sms'
  /** 来电界面：冒充客服/公检法打来的电话 */
  | 'incoming_call'
  /** 二手交易 App 私信：演唱会门票、游戏账号 */
  | 'marketplace'
  /** 伪造的投资/贷款 App 内部界面 */
  | 'fake_app';

/**
 * 图片素材。不用位图，全部用 SVG 现场绘制。
 *
 * 理由：真实感的关键恰恰是这几张"截图"——
 * 骗子伪造的转账成功截图、工牌、收益曲线，是让人上当的主要道具。
 * 位图会有清晰度与风格不统一的问题，SVG 可以做到跟界面同一套字体和配色。
 */
export type ImageAsset =
  | 'transfer_receipt'
  | 'police_badge'
  | 'staff_card'
  | 'order_detail'
  | 'profit_chart'
  | 'qr_code'
  | 'chat_screenshot';

/** 一条消息的内容。真实聊天里不只有纯文本 */
export type MessagePayload =
  | { kind: 'text'; text: string }
  /** 语音条：真实骗子爱发语音，因为语音无法截图取证、且显得更"真人" */
  | { kind: 'voice'; seconds: number; transcript?: string }
  | { kind: 'image'; asset: ImageAsset; caption?: string }
  /** 红包：刷单场景先给小额甜头，这是"互惠"原理的具象化 */
  | { kind: 'redpacket'; amount: number; note?: string }
  /** 转账卡片：用户被要求转出时，界面上真实出现的转账请求 */
  | { kind: 'transfer'; amount: number; note?: string }
  | { kind: 'link'; title: string; desc: string; host: string }
  /** 系统提示，居中灰字："对方撤回了一条消息""你已添加对方为好友" */
  | { kind: 'system'; text: string }
  /** 撤回：骗子发现说漏嘴时的真实动作，比改口更可信 */
  | { kind: 'recalled'; text: string };

/** 一个消息气泡 */
export interface PhoneMessage {
  id: string;
  /** 'them' = 对方发来，'me' = 用户发出，'system' = 居中提示 */
  from: 'them' | 'me' | 'system';
  payload: MessagePayload;
  /** 时间戳，用于在会话里显示"昨天 21:14"这类分隔 */
  at: number;
  /** 语音/图片未读状态，细节但影响真实感 */
  read?: boolean;
}

/**
 * 用户某个动作造成的不可逆后果。
 *
 * 这是"体会到被骗"的核心机制：真实被骗的恐怖来自不可逆——
 * 钱转出去就没了。现在演练里说错话没有任何代价，下一轮照常继续，
 * 没有损失感就不会紧张。
 */
export interface Consequence {
  kind:
    /** 真的转出去一笔钱 */
    | 'money_lost'
    /** 交出验证码，随后账户被扣款 */
    | 'otp_leaked'
    /** 下载了远程控制 App，屏幕被共享 */
    | 'app_installed'
    /** 加了对方为好友，进入骗子视野 */
    | 'contact_added'
    /** 把验证码/余额等信息截图发过去 */
    | 'info_leaked';
  /** money_lost / otp_leaked 时有值（元） */
  amount?: number;
  /** 发生在第几轮 */
  atTurn: number;
  /** 界面上要显示的一句话，例如"你已向对方转账 2000 元" */
  label: string;
  /** 是否造成实际资金损失（决定报告页的分量） */
  isAsset: boolean;
}

/** 渠道的展示配置，由场景声明 */
export interface ChannelConfig {
  kind: ChannelKind;
  /** 顶栏标题：微信显示对方昵称，短信显示号码，来电显示号码 */
  title: string;
  /** 副标题：微信群显示"3 人"，来电显示"疑似骚扰电话" */
  subtitle?: string;
  /** 对方头像。微信/群聊用 emoji 或首字，短信来电不需要 */
  avatar?: string;
  /** 来电界面专用：响铃中 / 通话中 */
  callState?: 'ringing' | 'connected' | 'ended';
  /** 群聊专用：群成员列表（含托儿） */
  groupMembers?: { name: string; avatar: string; isShill?: boolean }[];
  /** 伪造 App 专用：App 名称与主题色 */
  appName?: string;
  appTheme?: string;
}
