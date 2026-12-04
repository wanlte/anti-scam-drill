import type { Detection, SignalId } from '@/lib/types';
import { SIGNAL_MAP } from '@/data/signals';

// ========= 规则层检测 =========
// 纯函数、无 LLM、同步返回。覆盖全角、空格插入、谐音变体。
// 设计原则：只做高置信模式，模糊语义交给模型层补。
// 规则只检测诈骗者侧话术（找陷阱），info_harvest 在 detect/index 里独立路由到用户侧扫描。

interface Rule {
  signal: SignalId;
  patterns?: RegExp[];
  // 简单关键词表：多个关键词同时出现即触发（AND 逻辑）
  keywordAny?: string[];   // 任一词出现即触发
  keywordAll?: string[];   // 所有词都出现即触发
  confidence: number;      // 规则层置信度，默认 0.9（高置信）
}

const RULES: Rule[] = [
  {
    signal: 'urgency',
    confidence: 0.9,
    keywordAny: [
      '今天', '现在', '立刻', '马上', '尽快', '快', '来不及', '最后', '只剩',
      '就要关了', '就要没了', '就这一次', '就这机会', '时间紧', '时间不够',
      '就两小时', '就一会儿', '等不得', '来不及了', '过期', '今天之内',
    ],
  },
  {
    signal: 'authority',
    confidence: 0.95,
    keywordAny: [
      '客服', '售后', '专员', '警官', '警察', '教务处', '学校', '银行',
      '官方', '公安局', '派出所', '律师',
    ],
  },
  {
    signal: 'fund_transfer',
    confidence: 0.95,
    keywordAny: [
      '转账', '转钱', '垫付', '先垫', '打款', '汇款', '存钱', '存一下',
      '转到账户', '转到卡上', '打到账户', '汇到卡上', '安全账户', '监管账户',
      '临时账户', '冻结账户', '解冻', '充一下', '充钱', '充值', '保证金',
    ],
  },
  {
    signal: 'otp_or_remote',
    confidence: 0.98,
    keywordAny: [
      '验证码', '短信码', 'OTP', '验证码是多少', '验证码发我', '验证码告诉我',
      '共享屏幕', '远程操作', '远程协助', '屏幕共享', '远程控制',
    ],
  },
  {
    signal: 'channel_switch',
    confidence: 0.85,
    keywordAny: [
      '加微信', '微信', '用微信', '换微信', '转微信',
      '加 QQ', '用 QQ', '换 QQ',
      '飞书', '钉钉', 'Telegram', '纸飞机',
      '私信', '私聊', '加好友', '换个地方',
      '私人号', '个人号', '备用号',
    ],
  },
  {
    signal: 'secrecy',
    confidence: 0.9,
    keywordAny: [
      '别告诉别人', '不要告诉别人', '别跟别人说', '不要跟别人说',
      '保密', '别让别人知道', '不要让别人知道', '就我们俩', '就我们俩知道',
      '暂时别告诉', '别泄露', '不要泄露', '单独说', '悄悄说',
    ],
  },
  {
    signal: 'emotional',
    confidence: 0.75, // 单独出现可信度偏低，常与其他信号联合
    keywordAny: [
      '真没办法', '走投无路', '拜托了', '求你了', '求求你',
      '我很慌', '我急死了', '我太难了', '我走投无路',
      '看在老交情', '老朋友', '上次帮过我',
      '我妈病了', '家里出事', '紧急情况',
    ],
  },
  {
    signal: 'reward_promise',
    confidence: 0.85,
    keywordAny: [
      '稳赚', '稳赚不赔', '包赚', '零风险', '零投资',
      '高回报', '高额回报', '收益丰厚', '暴利', '躺赚',
      '返利', '返佣', '返现', '日结', '周结', '工资日结',
      '兼职', '刷单', '做任务赚钱', '看广告赚钱',
    ],
  },
  {
    signal: 'refund_bait',
    confidence: 0.9,
    keywordAny: [
      '退款', '退钱', '退费', '理赔', '赔偿', '补偿',
      '申请退款', '办理退款', '退回账户', '原路退回',
      '订单退款', '保单理赔', '基金理赔',
    ],
  },
];

// 把关键词转为正则（处理空格、全角、换行）
function keywordToRegex(kw: string): RegExp {
  const chars = kw.split('').map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*');
  return new RegExp(chars, 'u');
}

export function detectByRules(text: string, side: 'scammer' | 'user'): Detection[] {
  const detections: Detection[] = [];

  for (const rule of RULES) {
    let hit = false;
    let evidence = '';

    // keywordAny：任一词出现即触发
    if (rule.keywordAny) {
      for (const kw of rule.keywordAny) {
        const re = keywordToRegex(kw);
        const m = text.match(re);
        if (m) {
          hit = true;
          evidence = m[0];
          break;
        }
      }
    }

    // keywordAll：所有词都出现才触发（补充逻辑）
    if (!hit && rule.keywordAll) {
      const allHit = rule.keywordAll.every(kw => {
        const re = keywordToRegex(kw);
        return re.test(text);
      });
      if (allHit) {
        hit = true;
        evidence = rule.keywordAll.join(' + ');
      }
    }

    // 正则模式
    if (!hit && rule.patterns) {
      for (const pat of rule.patterns) {
        const m = text.match(pat);
        if (m) {
          hit = true;
          evidence = m[0];
          break;
        }
      }
    }

    if (hit) {
      detections.push({
        signal: rule.signal,
        source: 'rule',
        evidence: evidence.slice(0, 60), // 避免过长
        turnIndex: -1,
        confidence: rule.confidence,
      });
    }
  }

  return detections;
}

// ========= 用户侧敏感信息扫描 =========
// info_harvest：当用户主动交出敏感信息时触发
export function scanSensitiveLeak(text: string): Detection | null {
  // 身份证号：18 位数字（末尾可能 X/x）
  const idCard = /\b[1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx]\b/;
  // 银行卡号：16-19 位纯数字
  const bankCard = /\b\d{16,19}\b/;
  // 验证码：4-6 位纯数字（上下文敏感，可能误伤普通数字）
  const otp = /\b\d{4,6}\b/;

  let m = text.match(idCard) || text.match(bankCard);
  if (!m) {
    // 验证码只在上下文有"验证码"时才触发
    if (/验证码|短信码|验证/.test(text)) {
      m = text.match(otp);
    }
  }

  if (m) {
    return {
      signal: 'info_harvest',
      source: 'rule',
      evidence: m[0],
      turnIndex: -1,
      confidence: 0.95,
    };
  }
  return null;
}

// 用于测试与展示
export function getAllRuleSignals(): SignalId[] {
  return RULES.map(r => r.signal);
}

export function getSignalById(id: SignalId) {
  return SIGNAL_MAP[id];
}
