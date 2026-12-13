import type { DialogueRhythm } from './types';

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
    const parts = text.split(/[，,]/).filter(p => p.trim());
    const delays = parts.map(part => 800 + part.length * 50);

    return {
      splitIntoMultiple: true,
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
