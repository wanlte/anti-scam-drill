import type { Detection } from '@/lib/types';

// 合并两层检测结果：同 signal 去重，规则来源优先、模型补充。
// 如果同一 signal 在两层都命中，保留规则版本（高置信），丢弃模型版本。

export function mergeDetections(
  ruleResults: Detection[],
  modelResults: Detection[],
): Detection[] {
  const bySignal = new Map<string, Detection[]>();

  for (const d of ruleResults) {
    const arr = bySignal.get(d.signal) ?? [];
    arr.push({ ...d, source: 'rule' });
    bySignal.set(d.signal, arr);
  }
  for (const d of modelResults) {
    const arr = bySignal.get(d.signal);
    if (arr && arr.some(x => x.source === 'rule')) {
      // 规则层已命中，模型层同 signal 丢弃（避免重复）
      continue;
    }
    const list = arr ?? [];
    list.push({ ...d, source: 'model' });
    bySignal.set(d.signal, list);
  }

  // 合并后展平：每个 signal 保留置信度最高的一条
  const merged: Detection[] = [];
  for (const arr of bySignal.values()) {
    const best = arr.reduce((a, b) => (b.confidence > a.confidence ? b : a));
    merged.push(best);
  }
  return merged;
}
