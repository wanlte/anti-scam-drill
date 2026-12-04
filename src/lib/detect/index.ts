import type { Detection } from '@/lib/types';
import { detectByRules, scanSensitiveLeak } from './rules';
import { detectByModel } from './model';
import { mergeDetections } from './merge';
import { isLLMEnabled, makeEnvOpts } from '@/lib/llm/client';

// 检测入口。
// side='scammer': 对诈骗者话术检测（9 条陷阱信号）。
// side='user': 对用户回复检测（仅 info_harvest：是否交出敏感信息）。

export async function detectSignals(
  text: string,
  side: 'scammer' | 'user',
): Promise<Detection[]> {
  const ruleResults = detectSignalsSync(text, side);

  if (!isLLMEnabled()) {
    return ruleResults; // 完整降级
  }

  try {
    const modelResults = await detectByModel(text, side, makeEnvOpts());
    return mergeDetections(ruleResults, modelResults);
  } catch {
    return ruleResults; // 模型层失败 → 退回规则层
  }
}

export function detectSignalsSync(
  text: string,
  side: 'scammer' | 'user',
): Detection[] {
  if (side === 'user') {
    // 用户侧只扫敏感信息泄漏
    const leak = scanSensitiveLeak(text);
    return leak ? [leak] : [];
  }
  return detectByRules(text, side);
}
