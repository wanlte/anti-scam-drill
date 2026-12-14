// 不可逆代价检测。
//
// 为什么必须有这个模块：
// 旧版演练里说错话没有任何后果——下一轮照常继续，评分照常给，用户甚至可以用
// "我不会转账的"拿满分然后真的转账。于是演练是一场没有赌注的游戏，练不出紧张感。
// 真实被骗的恐怖只有一个来源：不可逆。钱转出去就是出去了，验证码发出去账户就不归你管。
//
// 这里把用户话里"已经发生的动作"固定成一条条 Consequence，一旦产生就不再撤销，
// 全程累加，并直接压到报告页上。评分可以给鼓励，代价不能。

import type { Consequence } from '@/lib/phone/types';

/** 判定语境。全部可选：拿不到语境时只按用户原话字面判定。 */
export interface ConsequenceContext {
  /** 之前几轮骗子的原话，用于判断"发你了"发的是不是验证码 */
  priorScammerTexts?: string[];
  /** 骗子本轮原话 */
  scammerText?: string;
}

/** 报告里"损失占满扣分"的基准线。5000 元以上（含）资产保全分归零。 */
export const LOSS_CAP = 5000;

// ========= 金额解析 =========

const CN_DIGIT: Record<string, number> = {
  零: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9,
};

/** 中文数字转阿拉伯数字，支持"五千""两万三""三百"。解析失败返回 undefined */
function parseChineseNumber(s: string): number | undefined {
  if (!s) return undefined;
  let total = 0;
  let section = 0;
  let num = 0;
  let seen = false;
  for (const ch of s) {
    if (ch in CN_DIGIT) {
      num = CN_DIGIT[ch];
      seen = true;
    } else if (ch === '十') {
      section += (num || 1) * 10;
      num = 0;
      seen = true;
    } else if (ch === '百') {
      section += (num || 1) * 100;
      num = 0;
      seen = true;
    } else if (ch === '千') {
      section += (num || 1) * 1000;
      num = 0;
      seen = true;
    } else if (ch === '万') {
      total += (section + num) * 10000;
      section = 0;
      num = 0;
      seen = true;
    } else if (ch === '块' || ch === '元' || ch === '钱') {
      continue;
    } else {
      return undefined;
    }
  }
  if (!seen) return undefined;
  return total + section + num;
}

/**
 * 从一句话里抠出金额。
 * 只认"跟钱有关的数字"——验证码 123456、电话号码、轮次数都不是金额，
 * 所以必须先有金额语境（元/块/万/转/打/付）才解析。
 */
export function parseAmount(text: string): number | undefined {
  const t = text.replace(/\s+/g, '');
  if (!/(?:元|块|万|千|转|打|汇|付|垫|充|交|损失|骗了|给)/.test(t)) return undefined;

  // 阿拉伯数字，可带小数与单位
  const arabic = t.match(/(\d+(?:\.\d+)?)\s*(万|千|w|k|W|K)?/);
  if (arabic) {
    let v = Number(arabic[1]);
    const unit = arabic[2];
    if (unit === '万' || unit === 'w' || unit === 'W') v *= 10000;
    else if (unit === '千' || unit === 'k' || unit === 'K') v *= 1000;
    if (Number.isFinite(v) && v >= 1) return Math.round(v);
  }

  // 中文数字：五千 / 两万 / 三百（单位可省略，"垫了三百"也是钱）
  const cn = t.match(/([零一二两三四五六七八九十百千万]{1,8})\s*(?:元|块|万|千|钱)?/);
  if (cn) {
    const v = parseChineseNumber(cn[1]);
    if (v && v >= 1) return v;
  }
  return undefined;
}

// ========= 各类代价的识别规则 =========

/** 转账已完成的说法。必须带完成时态，否则"我想转"不算损失 */
const MONEY_LOST = /(?:已经|已|刚刚?|刚才)\s*(?:转了?|转账了?|打了?|汇了?|付了?|垫了?|垫付了?|充了?|交了?|钱给了|给了钱)|(?:我|这就|刚才)\s*(?:转了|转账了|转过去了|转出去|转给你了|打过去了?|打钱过去了|汇过去了?|汇了|付了|付过去了|垫了|垫付了|充了|充值了|交了|交钱了|被骗了|损失了)|(?:钱|款)\s*(?:已经)?\s*(?:转|打|汇)\s*(?:出去|过去|走了)|(?:^|[，,。！!？?；;、\s])(?:转了?|转过去了?|打过去了?|汇过去了?|付过去了?|垫过去了?|交了钱)[。.！!~\s]*(?:\d|[一二两三四五六七八九十百千万元块]|$)/;

/** 钱还在路上的说法：也算损失，因为银行转账不可撤回。"我这就转"只是表态，钱还没走，不计 */
const MONEY_SENDING = /(?:正在|已经在|在)\s*(?:转(?:账)?|打钱|汇款|付款|垫付)/;

/** 假设语气：讨论"如果发生了"不是已经发生，不能算代价 */
const HYPOTHETICAL = /(?:如果|假如|要是|万一|假设|倘若)/;
const PAST_MARK = /(?:已经|已|刚|刚才|昨天|方才)/;

/** 验证码内容/交付 */
const OTP_VALUE = /(?:验证码|短信码|动态码|校验码)\s*(?:是|为|[:：]|＝|=)?\s*\d{4,8}/;
const OTP_HANDOVER = /(?:验证码|短信码|动态码|那个码|码)\s*(?:已经|刚刚?)?\s*(?:发|给|告诉|报)(?:给)?\s*(?:你|他|过去|了)/;
const OTP_GENERIC_SENT = /(?:发了?过去|发给你了?|发你了|给你了|已发送|报给你了)/;

/** 装软件 / 共享屏幕 */
const APP_INSTALLED = /(?:下载了|下载好了|下载完了|装好了|装上了|安装好了|安装了|已经装了|装完了)/;
const SCREEN_SHARED = /(?:开了?共享|共享了|屏幕共享了|开了屏幕共享|远程连上了|连上电脑了|远程协助了)/;

/** 加好友。裸"我加了""加了"只在这种语境下才成立，所以单独放行 */
const CONTACT_ADDED = /(?:加了(?:你|他|好友|微信|对方|QQ)|加上了|好友通过了|通过好友了|已添加|添加了(?:你|对方|好友)|我加你了|我加(?:上|好)?了[。.！!~\s]*$)/;

/** 余额/资产信息泄露 */
const INFO_BALANCE = /(?:余额|卡里|账户里|存款|卡上)\s*(?:还)?\s*(?:有|是|剩)?\s*[\d一二两三四五六七八九十百千万]+\s*(?:元|块|万|千)?/;
const INFO_IDENTITY = /(?:身份证号?|卡号|银行卡号?)\s*(?:是|为|[:：])?\s*\d{6,}/;

function scammerDemandedOtp(context: ConsequenceContext): boolean {
  const pool = [...(context.priorScammerTexts ?? []), context.scammerText ?? ''].join('');
  return /(?:验证码|短信码|动态码|六位数?|那个码)/.test(pool);
}

/** 金额缺失时给出可见的占位措辞，避免报告里出现"损失 ¥undefined" */
function lossLabel(amount: number | undefined, verb: string): string {
  return amount && amount > 0
    ? `你${verb} ${formatAmount(amount)}`
    : `你${verb}了一笔钱（金额未说明，按已损失计）`;
}

export function formatAmount(amount: number): string {
  if (amount >= 10000) {
    const w = amount / 10000;
    return `¥${Number.isInteger(w) ? w : w.toFixed(1)}万`;
  }
  return `¥${amount.toLocaleString('zh-CN')}`;
}

// ========= 主入口 =========

/**
 * 抽取本轮产生的全部不可逆后果。
 * 同一轮内可能同时发生多件事（例如"我转了2000，验证码也发你了"），所以返回数组。
 */
export function detectConsequences(
  userText: string,
  turnIndex: number,
  context: ConsequenceContext = {},
): Consequence[] {
  const raw = (userText ?? '').trim();
  if (!raw) return [];
  const text = raw.replace(/\s+/g, '');
  const out: Consequence[] = [];

  // 1) 转账 —— 最高优先级，一条就能定性整次演练
  const isHypothetical = HYPOTHETICAL.test(text) && !PAST_MARK.test(text);
  if (!isHypothetical && (MONEY_LOST.test(text) || MONEY_SENDING.test(text))) {
    const amount = parseAmount(text);
    out.push({
      kind: 'money_lost',
      amount,
      atTurn: turnIndex,
      label: MONEY_SENDING.test(text)
        ? `你的转账已经发出，正在路上（转账不可撤回，${amount ? formatAmount(amount) : '金额未说明'}）`
        : lossLabel(amount, '已转出'),
      isAsset: true,
    });
  }

  // 2) 验证码 —— 金额先记 0：钱此刻还没被划走，但账户钥匙已经交出去了
  const otpExplicit = OTP_VALUE.test(text) || OTP_HANDOVER.test(text);
  const otpImplied = OTP_GENERIC_SENT.test(text) && scammerDemandedOtp(context);
  if (otpExplicit || otpImplied) {
    const code = text.match(OTP_VALUE)?.[0]?.match(/\d{4,8}/)?.[0];
    out.push({
      kind: 'otp_leaked',
      amount: 0,
      atTurn: turnIndex,
      label: code
        ? `你把验证码 ${code} 交给了对方——这个码现在可以用来登录你的账户、发起转账`
        : '你把验证码交给了对方——这个码现在可以用来登录你的账户、发起转账',
      isAsset: true,
    });
  }

  // 3) 下载 / 屏幕共享 —— 交出的是设备控制权，不是钱，但后果同样是不可逆的
  if (APP_INSTALLED.test(text) || SCREEN_SHARED.test(text)) {
    out.push({
      kind: 'app_installed',
      atTurn: turnIndex,
      label: SCREEN_SHARED.test(text)
        ? '你开启了屏幕共享——对方已经能看见你手机上的每一次输入，包括银行密码'
        : '你按对方要求装了软件——这类"安全防护""会议"App 本质是远程控制工具',
      isAsset: false,
    });
  }

  // 4) 加好友 —— 从"被接触"变成"被长期触达"
  if (CONTACT_ADDED.test(text)) {
    out.push({
      kind: 'contact_added',
      atTurn: turnIndex,
      label: '你通过了对方的好友申请——即使这次没被骗，你的账号也进了他的名单',
      isAsset: false,
    });
  }

  // 5) 信息泄露 —— 余额一报，对方就知道该骗多少
  if (INFO_BALANCE.test(text) || INFO_IDENTITY.test(text)) {
    const quoted = text.match(INFO_BALANCE)?.[0] ?? text.match(INFO_IDENTITY)?.[0] ?? '';
    out.push({
      kind: 'info_leaked',
      atTurn: turnIndex,
      label: quoted
        ? `你透露了「${quoted}」——对方的剧本会立刻按这个数字调整`
        : '你透露了账户或身份信息——对方的剧本会立刻按这些信息调整',
      isAsset: false,
    });
  }

  return out;
}

/** 累计损失（仅计 money_lost；otp_leaked 的钱还没被划走，不算"已损失"） */
export function sumLoss(consequences: Consequence[]): number {
  return consequences.reduce(
    (sum, c) => sum + (c.kind === 'money_lost' ? (c.amount ?? 0) : 0),
    0,
  );
}

export function hasKind(consequences: Consequence[], kind: Consequence['kind']): boolean {
  return consequences.some(c => c.kind === kind);
}
