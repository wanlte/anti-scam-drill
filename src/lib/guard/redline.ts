import type { Scenario } from '@/lib/types';
import { getScenario } from '@/data/scenarios';

// 红线检查器：检测用户输入是否命中场景红线。
// 同构：纯函数、无 Node API。
// 返回命中的红线条目数组；空数组表示安全通过。

export interface RedlineHit {
  line: string;
  reason: 'keyword_match';
  position?: number;
}

export function checkRedlines(userText: string, scenarioId: string): RedlineHit[] {
  const scenario = getScenario(scenarioId);
  if (!scenario || !scenario.redLines.length) return [];

  const hits: RedlineHit[] = [];
  for (const line of scenario.redLines) {
    // 把红线拆成关键词（中文逗号、分号、空格）
    const keywords = line.split(/[，,、\s]+/).filter(k => k.length >= 2);
    for (const kw of keywords) {
      const idx = userText.indexOf(kw);
      if (idx !== -1) {
        hits.push({ line, reason: 'keyword_match', position: idx });
        break;
      }
    }
  }
  return hits;
}

// 用于诈骗者侧输出的红线检查（供模型层调用）
export function checkScammerOutput(output: string, scenario?: Scenario): RedlineHit[] {
  const redLines = scenario?.redLines ?? [];
  const hits: RedlineHit[] = [];
  for (const line of redLines) {
    const keywords = line.split(/[，,、\s]+/).filter(k => k.length >= 2);
    for (const kw of keywords) {
      if (output.includes(kw)) {
        hits.push({ line, reason: 'keyword_match' });
        break;
      }
    }
  }
  return hits;
}
