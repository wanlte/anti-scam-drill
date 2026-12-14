import type { DialogueRhythm } from './types';

/** 单轮最多拆成几条消息。真人连发通常 1-3 条，拆太碎反而不像人 */
const MAX_PARTS = 3;

/**
 * 判断这一轮该不该演"撤回一条消息"。
 *
 * 真实的骗子有一个比改口更自然的动作：发出去发现说漏了，撤回。
 * 常见于两种时刻——
 *   1. 被用户当场指出破绽（"你怎么知道我的卡号"），骗子撤回那条暴露信息的消息；
 *   2. 情绪上头时脱口而出威胁（"你不配合就等着被抓"），随后撤回想装作没说过。
 *
 * 撤回之所以真实，是因为它带着"掩饰"的意味：一个坦荡的官方客服
 * 不会撤消息，只有心里有鬼的人才会。这个动作本身就是破绽的证据，
 * 但用户往往因为它的"自然"而放过。
 *
 * @param text 这轮骗子要说的话
 * @param vigilance 用户当前警觉度，越高越容易被骗子察觉"说漏了"
 * @param trigger 本轮的触发语：用户是否点出了具体破绽
 */
export function shouldRetract(
  text: string,
  vigilance: number,
  trigger?: 'exposed' | 'threat' | null,
): boolean {
  // 撤回必须有理由，不能随机演——随机撤回会让用户觉得系统在抽风
  if (trigger !== 'exposed' && trigger !== 'threat') return false;

  // 太短的话撤了没意义（撤回"嗯"不构成掩饰）
  if (text.length < 12) return false;

  // 用户还没起疑时，骗子不需要掩饰
  if (vigilance < 0.5) return false;

  // 整句话里没有值得撤的内容，就别演——看不出动机的撤回反而假
  if (pickRetractedContent(text) === null) return false;

  return true;
}

/**
 * 算出撤回的那句话：取文本里最可能"说漏嘴"的一段。
 *
 * 关键在于撤回必须撤"有信息量"的那句。撤回一句"你好"或"您现在报警"
 * 毫无意义——骗子撤的是那句带数字、带机构、带承诺的，
 * 因为只有那句会被人拿去核实、截图、当证据。
 *
 * 若整句话都不含危险信息，返回 null：宁可不演撤回，
 * 也不要演一个看不出动机的撤回（那会让用户觉得系统抽风）。
 */
export function pickRetractedContent(text: string): string | null {
  // 分句后逐段打分，取最"不该说出口"的那段
  const clauses = text.split(/[，。！？；]/).map(c => c.trim()).filter(Boolean);
  if (clauses.length === 0) return null;

  const risky = [
    /\d{3,}/,                    // 具体数字：金额、工号、卡号、警号
    /(银行|公安|监管|法院|检察院|平台|官方|部门)/,  // 具体机构
    /(保证|一定|百分百|肯定|绝对|承诺|退你|返你)/,   // 承诺
    /(账户|卡号|密码|验证码|余额)/,                 // 敏感信息
  ];

  let best: { clause: string; score: number } | null = null;
  for (const clause of clauses) {
    // 太短的分句撤了没意义
    if (clause.length < 6) continue;
    const score = risky.reduce((n, re) => n + (re.test(clause) ? 1 : 0), 0);
    if (score > 0 && (!best || score > best.score)) {
      best = { clause, score };
    }
  }

  // 全句都没有危险信息 → 不撤
  if (!best) return null;
  return best.clause.length > 28 ? best.clause.slice(0, 28) : best.clause;
}

/** 计算对话节奏
 * 根据文本长度和内容计算打字延迟、短句拆分
 */
export function computeRhythm(
  text: string,
  options?: { vigilance?: number; trigger?: 'exposed' | 'threat' | null },
): DialogueRhythm {
  const charCount = text.length;
  const retract = shouldRetract(text, options?.vigilance ?? 0, options?.trigger ?? null);

  // 短句（<=30字）：不拆分
  if (charCount <= 30) {
    return {
      splitIntoMultiple: false,
      parts: [text],
      delays: [1000 + charCount * 30],
      simulateRetract: retract,
      retractedContent: retract ? (pickRetractedContent(text) ?? undefined) : undefined,
    };
  }

  // 长句（>30字 + 含逗号）：按逗号拆分
  if (text.includes('，') || text.includes(',')) {
    const raw = text.split(/[，,]/).filter(p => p.trim());

    // 超过上限时，把尾部合并到最后一组，避免刷屏式连发
    let parts = raw;
    if (raw.length > MAX_PARTS) {
      const head = raw.slice(0, MAX_PARTS - 1);
      const tail = raw.slice(MAX_PARTS - 1).join('，');
      parts = [...head, tail];
    }

    const delays = parts.map(part => 800 + part.length * 50);

    return {
      splitIntoMultiple: parts.length > 1,
      parts,
      delays,
      simulateRetract: retract,
      retractedContent: retract ? (pickRetractedContent(text) ?? undefined) : undefined,
    };
  }

  // 长句但不含逗号：不拆分
  return {
    splitIntoMultiple: false,
    parts: [text],
    delays: [1000 + charCount * 30],
    simulateRetract: retract,
    retractedContent: retract ? (pickRetractedContent(text) ?? undefined) : undefined,
  };
}
