// 意图兼容层
// 将 EmotionVector 映射到旧的 UserIntent 类型，用于与现有系统兼容。

import type { UserIntent } from '@/lib/types';
import type { EmotionVector } from './types';

/**
 * 映射规则（按优先级）：
 * 1. vigilance >= 0.8 && trust < 0.3 → 'hangup'
 * 2. fear >= 0.7 && vigilance >= 0.5 → 'help'
 * 3. vigilance >= 0.6 || hesitation >= 0.6 → 'defensive'
 * 4. 默认 → 'normal'
 */
export function mapEmotionToIntent(ev: EmotionVector): UserIntent {
  // Rule 1: 高警觉 + 低信任 → 挂断
  if (ev.vigilance >= 0.8 && ev.trust < 0.3) {
    return 'hangup';
  }
  // Rule 2: 高恐惧 + 高警觉 → 求助
  if (ev.fear >= 0.7 && ev.vigilance >= 0.5) {
    return 'help';
  }
  // Rule 3: 高警觉或高犹豫 → 防守
  if (ev.vigilance >= 0.6 || ev.hesitation >= 0.6) {
    return 'defensive';
  }
  // Rule 4: 默认
  return 'normal';
}
