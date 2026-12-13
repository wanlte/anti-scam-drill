import type { DialogueRhythm } from './types';

/** 单轮最多拆成几条消息。真人连发通常 1-3 条，拆太碎反而不像人 */
const MAX_PARTS = 3;

/**
 * 计算对话节奏
 * 根据文本长度和内容计算打字延迟、短句拆分
 */
export function computeRhythm(text: string): DialogueRhythm {
  const charCount = text.length;

  // 短句（<=30字）：不拆分
  if (charCount <= 30) {
    return {
      splitIntoMultiple: false,
      parts: [text],
      delays: [1000 + charCount * 30],
      simulateRetract: false,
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
      simulateRetract: false,
    };
  }

  // 长句但不含逗号：不拆分
  return {
    splitIntoMultiple: false,
    parts: [text],
    delays: [1000 + charCount * 30],
    simulateRetract: false,
  };
}
