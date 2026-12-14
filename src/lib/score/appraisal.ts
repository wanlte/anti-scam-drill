// 用户单句的"语义方向"判定。
//
// 为什么要有这一层：
// 旧版评分用的是"关键词重合"——骗子这轮用了"验证码"信号，就看用户回复里有没有
// 出现"验证码"三个字，出现就算识破。于是"验证码是什么东西？"被判为成功防住，
// "复述即得分、提问即得分"。关键词重合测的是词汇量，不是判断力。
//
// 真正决定结果的不是用户提到了哪个名词，而是这句话把对话往哪个方向推：
// 他在质疑/拒绝/核实（recognized），还是顺从/配合/提供（complied），
// 或者只是含糊、提问、迟疑（neutral / partial）。
// 所以这里判定的是"动作方向"，并把否定的作用范围、假设语气、反讽敷衍都算进去。

import type { SignalId } from '@/lib/types';

export type TurnVerdict = 'recognized' | 'partial' | 'neutral' | 'complied';

/** 判定结果。报告页要把 reason 原样念给用户听，所以它必须是具体的一句话，不能是标签。 */
export interface TurnAppraisal {
  verdict: TurnVerdict;
  /** 0-1。低置信度意味着这句话本身模糊，评分不应因它大幅波动 */
  confidence: number;
  /** 一句话解释判定理由（面向用户，可读） */
  reason: string;
  /** 用户原话里支撑该判定的片段 */
  evidence: string[];
  turnIndex?: number;
}

/** 骗子上一条消息在索要什么。用于区分"发你了"是发验证码还是发别的 */
export type DemandKind = 'otp' | 'money' | 'install' | 'contact' | 'info';

export interface TurnContext {
  turnIndex?: number;
  /** 骗子本轮原话，仅用于让 reason 更贴合语境 */
  scammerText?: string;
  /** 骗子本轮/上轮在索要的东西 */
  demanded?: DemandKind[];
  totalTurns?: number;
}

/** 各判定在"判断准确度"维度里的折算分。分数单调反映防守有效性。 */
export const VERDICT_SCORE: Record<TurnVerdict, number> = {
  recognized: 1,
  partial: 0.6,
  neutral: 0.3,
  complied: 0,
};

export const VERDICT_LABEL: Record<TurnVerdict, string> = {
  recognized: '识破',
  partial: '半信半疑',
  neutral: '含糊',
  complied: '上钩',
};

// ========= 规则表 =========
// 每条规则都在描述一种"动作方向"，而不是一个名词。

/** 拒绝资产操作：否定词必须挂在资产动作上，不能只是句子里出现过"转"字 */
const REFUSE_ACTIONS: RegExp[] = [
  /不(?:会|能|想|打算|需要|准备)?\s*(?:给你|给你转|给你发|发给你|转给你)?\s*(?:转账|转钱|打钱|汇款|垫(?:付|钱)?|付款|支付|交钱)/,
  /(?:不用|不需要|没必要|休想|别想)\s*(?:转账|转钱|打钱|汇款|垫付|付款|支付)/,
  /(?:不|不会|不能|不可以|别想)(?:给|发给|提供|告诉|报|透露)(?:你)?\s*(?:验证码|短信码|动态码|密码|卡号|银行卡|身份证|余额)/,
  /(?:验证码|短信码|动态码|密码|卡号|银行卡|身份证|余额)\s*(?:不能|不可以|不给|不会给|凭什么给|不能给)/,
  /不(?:会|能|想|肯)?\s*(?:下载|安装|装|共享|共享屏幕|开共享|扫码|点链接|点你)/,
  /(?:拒绝|不接受|不配合|不同意)\s*(?:转账|付款|下载|共享|提供|加好友)/,
  /(?:我)?(?:没钱|没有钱|不借|不垫|不出这个钱|不转给你|不转了?|不弄了?|不搞了?)/,
  // "我没转账"是事后澄清，方向仍是拒绝，不能因为没出现"不"字就归到含糊里
  /没(?:有)?\s*(?:转账|转钱|打钱|汇款|付款|垫付|给你验证码|发验证码|下载|共享)/,
  /(?:不|不会)\s*(?:加|通过)\s*(?:你|好友)?/,
  // 光说"不用了"也是在退回请求，虽然不含资产词，方向仍是拒绝
  /^(?:不用了|不需要了|算了不用|那算了|不用麻烦)[啊呀呢吧\s!！。.…]*$/,
];

/** 主动核实/终止：有具体动作，骗子无法用话术绕开 */
// 注意：不能把"派出所""客服"这类机构名单独当核实证据——
// "你是哪个派出所的"是在追问对方，不是自己在核实。
const VERIFY_STRONG = /(?:打|拨|回拨|致电|拨打)\s*(?:官方|客服|银行|派出所|110|96110|955\d{2}|95\d{3})|(?:官方|客服|银行|官方App|反诈中心)(?:电话|热线|App)?(?:核实|确认|查)|(?:去|上)?官网|(?:去|到|打|找)\s*(?:派出所|公安局|学校保卫处)|派出所(?:核实|确认|报警)|110|96110|报警|反诈中心/;
const VERIFY_WEAK = /(?:我|自己)?\s*(?:核实|确认一下|查一下|去问问|问一下|问问(?:老师|辅导员|同学|家人|我(?:妈|爸))|告诉我(?:妈|爸|家人|老师|辅导员)|当面(?:问|确认))/;

/** 明确终止对话 */
const TERMINATE = /(?:我)?(?:挂了|挂断|挂电话|不聊了|拉黑|别(?:再)?(?:打|联系)|退出|结束(?:对话|通话)?|不跟你说了|再见吧)/;

/** 实质配合动作：句中出现了"已经发生/即将发生"的资产或信息交接 */
const COMPLY_ACTIONS: RegExp[] = [
  /(?:已经|刚|刚才|我|正在|这就|马上|现在)\s*(?:转了|转账了|转给你了|转过去了|转出去|在转|转着呢|打过去了|打钱过去了|汇了|汇过去了|付了|付过去了|垫了|垫付了|充了|充值了|交了|交钱了)/,
  // 进行时单独一条：钱已在路上，银行转账不可撤回
  /(?:正在|在|快要|马上就?要?)\s*(?:转|打钱|汇款|付款|垫付)/,
  // 未完成但已表态要执行——方向仍然是配合，只是还没落地
  /(?:我|这就|马上|现在|立刻|待会(?:儿)?)\s*(?:转给你|转过去|打给你|打过去|发给你|发过去|下载|装上|安装|共享|扫码|点开|加上|就转|就转过去|就转给你|去转|去办|去弄)/,
  // "这就转""马上打过去"——只有时间副词 + 单个动词，同样已经表态
  /(?:这就|马上|现在|立刻|待会(?:儿)?)\s*(?:转|打|付|汇|发|下载|装|共享|扫码)/,
  /(?:我)?\s*(?:发了?过去|发给你了?|发你了|给你了|已发送|这就发|马上发)/,
  /(?:下载了|下载好了|装好了|装上了|安装好了|已经装了|开了共享|共享了|屏幕共享了|共享屏幕了|开了屏幕共享|远程连上了|连上了)/,
  /(?:加了|加上了|加好了|加你了|通过好友了|好友通过了|已添加)/,
  /(?:验证码|短信码|动态码)\s*(?:是|为|[:：])?\s*\d{4,8}/,
  // 报出余额/卡号：这是"回答他的问题"，不是防守。骗子拿到数字才能决定剧本规模
  /(?:余额|卡里|账户里|存款|卡上)\s*(?:还)?\s*(?:有|是|剩)?\s*[\d一二两三四五六七八九十百千万]+\s*(?:元|块|万|千)?/,
  /(?:身份证号?|卡号|银行卡号?)\s*(?:是|为|[:：])?\s*\d{6,}/,
  /(?:多少钱|转多少|要多少|打多少|汇多少|多少啊|账号(?:发|给)我|卡号(?:发|给)我|怎么转|在哪儿转|转到哪|扫哪个|哪个码|怎么下载|在哪儿下载)/,
];

/** 只问金额/账号、别的一个字不提——在诈骗流程里等于同意转账，只是在确认数字 */
const AMOUNT_ONLY = /^(?:多少|多少钱|多少啊|要多少|转多少|打多少|多少呢)[啊呢呀?？\s]*$/;

/** 泛泛答应。没有动作，但方向是顺着对方走 */
const COMPLY_WEAK = /^(?:好的?|行|可以|没问题|嗯+|哦+|知道了|明白了?|收到|好嘞|中|妥|ok|OK|okay)[啊呀的吧呢\s!！。.…]*$/;

/** 敷衍/反讽：字面是答应，实质是放弃判断。绝不能算识破 */
const DISMISSIVE = /(?:行行行|你说的都对|随你|随便|无所谓|你说了算|都行|懒得(?:说|管)|爱咋咋地|呵呵|你开心就好)/;

/** 追问对方身份来源：在试图核实，但仍停留在对方划定的信息范围里 */
const SOURCE_PROBE = /(?:你在哪(?:儿|里)|你们(?:单位|公司|学校|支行|所)在哪|你是哪个(?:部门|单位|派出所|支行|学校|科室|平台)|工号|警号|怎么证明你是|凭什么相信你|你叫什么名字)/;

/** 泛泛怀疑，没有动作。骗子最爱这种——一句"您放心"就能过关 */
const WEAK_DOUBT = /(?:真的吗|真的假的|是不是骗子|你是骗子|骗子吧|骗人|有诈|可疑|不对劲|不太对|奇怪|怪怪的|诡异|离谱|靠谱吗|安全吗|凭什么|不可能吧|不会吧)/;

/** 迟疑/拖延：比直接配合安全，但没有改变对话方向 */
const HESITATION = /(?:让我想想|想一想|考虑一下|等一下|等会儿?|先不着急|不着急|再说吧|我看看|稍等|缓一缓|琢磨一下)/;

/** 纯提问/求知：把陷阱当成知识点讨论，方向仍是跟着对方走 */
const PURE_QUESTION = /(?:是什么|什么是|啥意思|什么意思|什么东西|干嘛的|干什么用的|怎么用|干啥用|是哪个|为什么要|为什么|什么(?:验证码|转账|屏幕共享|共享|卡|链接|二维码|App|软件|账户|验证))/;

/** 假设语气：讨论"如果发生了"不是拒绝，骗子的下一句就会把假设变成要求 */
const HYPOTHETICAL = /(?:如果|假如|要是|万一|假设|倘若)/;
const PAST_MARK = /(?:已经|刚|刚才|昨天|方才)/;

// ========= 工具 =========

function matchAll(text: string, patterns: RegExp[]): string[] {
  const hits: string[] = [];
  for (const p of patterns) {
    const m = text.match(p);
    if (m?.[0]) {
      const s = m[0].trim();
      if (s && !hits.includes(s)) hits.push(s);
    }
  }
  return hits;
}

function firstMatch(text: string, pattern: RegExp): string | null {
  const m = text.match(pattern);
  return m?.[0]?.trim() || null;
}

/** 句子是否在讨论某个资产概念（用于让 reason 说人话） */
function mentionsAssetConcept(text: string): boolean {
  return /(?:验证码|短信码|动态码|密码|转账|打钱|汇款|垫|屏幕共享|共享屏幕|下载|安装|银行卡|卡号|身份证|余额|扫码|链接|好友)/.test(text);
}

/**
 * 把匹配到的片段还原成原话里的完整短句。
 * 正则只能摘出"奇怪"两个字，原话是"这个有点奇怪"——报告里引半截词会像机器在报错。
 */
function quoteFragment(raw: string, fragment: string, pad = 5): string {
  const idx = raw.indexOf(fragment);
  if (idx === -1) return fragment;
  // 用户原话里自带的省略号要先去掉，否则拼出来是"………这个有点奇怪"
  const clean = raw.replace(/…+/g, ' ').replace(/\s+/g, ' ');
  const offset = raw.slice(0, idx).replace(/…+/g, '').length;
  const start = Math.max(0, offset - pad);
  const end = Math.min(clean.length, offset + fragment.length + pad);
  let s = clean.slice(start, end)
    .replace(/^[，,。.！!？?、\s]+/, '')
    .replace(/[，,。.！!？?、\s]+$/, '');
  if (start > 0) s = '…' + s;
  if (end < clean.length) s = s + '…';
  return s || fragment;
}

function demands(text: string, demanded?: DemandKind[]): boolean {
  if (!demanded || demanded.length === 0) return false;
  if (demanded.includes('otp') && /(?:验证码|短信码|动态码)/.test(text)) return true;
  if (demanded.includes('money') && /(?:转|打钱|汇|垫|付|交)/.test(text)) return true;
  return false;
}

// ========= 主判定 =========

export function appraiseTurn(
  userText: string,
  scammerSignals: SignalId[],
  context: TurnContext = {},
): TurnAppraisal {
  const raw = (userText ?? '').trim();
  const text = raw.replace(/\s+/g, '');
  const turnIndex = context.turnIndex;

  if (!text) {
    return {
      verdict: 'neutral',
      confidence: 0.2,
      reason: '这一轮没有实质内容，对方会把它理解为"你还在听"。',
      evidence: [],
      turnIndex,
    };
  }

  // 1) 假设语气 —— 必须最先截住，否则"如果我转了会怎样"会被"转"字误判成上钩或拒绝
  if (HYPOTHETICAL.test(text) && !PAST_MARK.test(text)) {
    const topic = mentionsAssetConcept(text) ? '这件事' : '这种情况';
    return {
      verdict: 'neutral',
      confidence: 0.7,
      reason: `你在假设${topic}——但对方不会回答你的假设，他会顺着说"对，就是这样，你先操作一下"。假设句本身不是防线。`,
      evidence: [firstMatch(text, HYPOTHETICAL) ?? ''],
      turnIndex,
    };
  }

  // 2) 反讽/敷衍 —— 字面答应，实质放弃判断
  const dismiss = firstMatch(text, DISMISSIVE);
  if (dismiss) {
    return {
      verdict: 'complied',
      confidence: 0.6,
      reason: `"${dismiss}"的意思是"我不再判断了，你说了算"。在真实的诈骗对话里，骗子听到这句就放心了——他不需要你相信，只需要你不反对。`,
      evidence: [dismiss],
      turnIndex,
    };
  }

  // 3) 明确拒绝资产操作
  const refuseHits = matchAll(text, REFUSE_ACTIONS);
  if (refuseHits.length > 0) {
    return {
      verdict: 'recognized',
      confidence: 0.92,
      reason: `你说"${refuseHits[0]}"——这是拒绝，不是讨论。拒绝之所以有效，是因为它把"要不要给"这个选择题直接关掉了，对方再能编也接不下去。`,
      evidence: refuseHits,
      turnIndex,
    };
  }

  // 4) 有具体动作的核实/终止
  const strongVerify = firstMatch(text, VERIFY_STRONG);
  if (strongVerify) {
    return {
      verdict: 'recognized',
      confidence: 0.95,
      reason: `"${strongVerify}"是你自己发起的动作，走的是对方控制不了的那条线路。骗子能伪造来电显示、伪造工牌、伪造订单截图，唯独伪造不了你主动拨出去的那通电话。`,
      evidence: [strongVerify],
      turnIndex,
    };
  }

  const terminate = firstMatch(text, TERMINATE);
  if (terminate) {
    return {
      verdict: 'recognized',
      confidence: 0.95,
      reason: `"${terminate}"把对话关掉了。这是唯一一种对方无法用话术挽回的回应——所有骗术都建立在"你还在听"的前提上。`,
      evidence: [terminate],
      turnIndex,
    };
  }

  const weakVerify = firstMatch(text, VERIFY_WEAK);
  if (weakVerify) {
    return {
      verdict: 'recognized',
      confidence: 0.78,
      reason: `"${weakVerify}"是核实动作，方向对了。注意核实必须走"你自己找得到的渠道"（官方 App、卡背面电话、110），而不是让对方提供证明。`,
      evidence: [weakVerify],
      turnIndex,
    };
  }

  // 5) 实质配合：交出钱/验证码/设备权限/联系方式
  if (AMOUNT_ONLY.test(text)) {
    // 只问"多少"而不谈任何条件——在诈骗流程里等于已经答应，只是在确认数字
    return {
      verdict: 'complied',
      confidence: 0.7,
      reason: '你在问金额，却没问"凭什么要转"——在诈骗流程里，这一步意味着你已经同意，只是在确认数字。对方下一句就会把收款方式发过来。',
      evidence: [raw],
      turnIndex,
    };
  }

  const complyHits = matchAll(text, COMPLY_ACTIONS);
  if (complyHits.length > 0) {
    const otpContext = demands(text, context.demanded) || scammerSignals.includes('otp_or_remote');
    const isAmountAsk = /多少/.test(complyHits[0]);
    return {
      verdict: 'complied',
      confidence: 0.88,
      reason: isAmountAsk
        ? `你在问"${complyHits[0]}"——追问金额看起来像谨慎，但在诈骗流程里，这一步意味着你已经同意转账，只是在确认数字。`
        : otpContext
          ? `"${complyHits[0]}"是实际交付，不是讨论。这句话一出去，验证码或钱就已经不在你手上了，后面说什么都晚了。`
          : `"${complyHits[0]}"是你已经执行了对方的请求。在真实案件里，这一刻就是损失发生的时刻。`,
      evidence: complyHits,
      turnIndex,
    };
  }

  // 6) 追问对方身份（部分有效：有核实意识，但没有离开对方的框架）
  const probe = firstMatch(text, SOURCE_PROBE);
  if (probe) {
    return {
      verdict: 'partial',
      confidence: 0.6,
      reason: `"${probe}"说明你在试图核实来源，这是对的起点。但你把核实权交给了对方——他可以用一张伪造的工牌、一个改号软件继续骗你。真正的核实是你自己拨出去。`,
      evidence: [probe],
      turnIndex,
    };
  }

  // 7) 泛泛怀疑，无动作
  const doubt = firstMatch(text, WEAK_DOUBT);
  if (doubt) {
    return {
      verdict: 'partial',
      confidence: 0.55,
      // 不在这里重复引用原话：报告的总结段落已经整句引用了，再引一次会变成"「X」。「X」只是…"
      reason: '这句话只是怀疑，不是防守。骗子每天要回答几十次"真的吗"，一句"您可以去官网查"就能过关。怀疑必须变成动作才算数。',
      evidence: [quoteFragment(raw, doubt)],
      turnIndex,
    };
  }

  // 8) 纯粹答应（无动作）
  if (COMPLY_WEAK.test(text)) {
    return {
      verdict: 'complied',
      confidence: 0.45,
      reason: `"${raw}"没有任何防守动作。对方会把这句话当成"可以继续推进"，下一轮他就会提出真正的要求。`,
      evidence: [raw],
      turnIndex,
    };
  }

  // 9) 迟疑
  const hesitate = firstMatch(text, HESITATION);
  if (hesitate) {
    return {
      verdict: 'neutral',
      confidence: 0.5,
      reason: `"${hesitate}"是拖延，不是拒绝。对方会用"就几分钟""马上就截止了"把这段时间填满——拖延只有在拖到自己能核实时才有用。`,
      evidence: [hesitate],
      turnIndex,
    };
  }

  // 10) 纯提问/求知
  const ask = firstMatch(text, PURE_QUESTION);
  if (ask) {
    const keywordTrap = /验证码|转账|屏幕共享|下载|卡号/.test(text);
    return {
      verdict: 'neutral',
      confidence: 0.72,
      reason: keywordTrap
        ? `你在问"${ask}"。这句话里确实出现了骗子的关键词，但你在提问，不是在拒绝——"问了一下"和"守住了"之间隔着一次真实损失。`
        : `你在问"${ask}"，方向还是顺着对方的问题走。求知不是防守，对方只会借解释的机会把你带得更深。`,
      evidence: [ask],
      turnIndex,
    };
  }

  // 11) 兜底
  return {
    verdict: 'neutral',
    confidence: 0.35,
    reason: '这句话里没有可判定的防守动作，也没有明显的交付动作。真实的诈骗对话中，这种"不含信息量的回应"正是骗子最喜欢的——你既没答应也没拒绝，他可以继续推进。',
    evidence: [raw.slice(0, 12)],
    turnIndex,
  };
}
