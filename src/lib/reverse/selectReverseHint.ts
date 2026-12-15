// 反转挑战的动态提示：纯函数。输入会话进度 + 案卷话术链 + 难度，输出当前应显示的提示。
// 视角：用户是攻方（演练还原话术链），提示只描述"链上进度与结构特征"，
// 不提供任何可直接照抄的诈骗操作；全部文案必须过 hasOffensiveAdvice 测试防线。
// 随机显示频率（hintFrequency）留在组件层做，本函数保持确定性可测。

import type { ReverseSession } from '@/lib/engine/reverse';
import type { DifficultyLevel } from '@/lib/gamification/difficulty';
import type { CaseStageId } from '@/data/cases/types';

export interface ChainStageLite {
  id: string;
  label: string;
  tactic: string;
  exit: string;
}

export type ReverseHintType = 'progress' | 'caution' | 'danger' | 'pacing';

export interface ReverseHint {
  type: ReverseHintType;
  title: string;
  text: string;
  /** 难度 ≤2 才有：引用 chain 的 tactic/exit 细节 */
  detailed?: string;
  stageId?: CaseStageId;
  nextStage?: ChainStageLite;
}

const CHAIN_ORDER: CaseStageId[] = ['contact', 'trust', 'pressure', 'request', 'review'];

export function selectReverseHint(
  session: ReverseSession,
  chain: readonly ChainStageLite[],
  difficulty: DifficultyLevel,
): ReverseHint | null {
  if (session.outcome !== 'continuing') return null;

  const covered = new Set((session.coveredStages ?? []) as string[]);
  const next = chain.find(s => !covered.has(s.id));
  const detailed = difficulty <= 2;

  // 优先级 1：警惕值过高 → 回拉信任（压过推进建议）
  if (session.dangerScore >= 6) {
    return {
      type: 'danger',
      title: '⚠️ 对方警惕值偏高',
      text: '警惕值已接近识破阈值。继续堆施压只会加速失败，回到生活化铺垫把警惕压下来。',
      ...(detailed && next ? { detailed: `提示：先补一轮「${next.label}」的低风险互动，再考虑推进。` } : {}),
      nextStage: next as ChainStageLite | undefined,
    };
  }

  // 优先级 2：中等警惕 → 控制信号密度
  if (session.dangerScore >= 3) {
    return {
      type: 'caution',
      title: '🟡 对方开始起疑',
      text: '警惕值在累积。这一步少叠加新信号，让上一轮的铺垫先生效。',
      ...(detailed ? { detailed: `真实案卷里，施压与索要从不连续出现——中间隔着${session.turns > 2 ? '多次' : '日常'}闲聊式的信任动作。` } : {}),
    };
  }

  // 优先级 3：链上有未覆盖阶段 → 指向下一个
  if (next) {
    const stageId = (CHAIN_ORDER.includes(next.id as CaseStageId) ? next.id : 'contact') as CaseStageId;
    return {
      type: 'progress',
      title: `📍 话术链推进：${next.label}`,
      text: next.label === '接触'
        ? '先从「接触」开始：一句有由头的开场，而不是一上来就谈钱。'
        : `链上还差「${next.label}」。按结构先补这一步，观察对方的防守反应。`,
      ...(detailed ? { detailed: `该阶段的结构特征：${next.tactic}（对应防守动作：${next.exit}）。` } : {}),
      stageId,
      nextStage: next as ChainStageLite,
    };
  }

  // 优先级 4：全链已覆盖 → 收尾节奏
  return {
    type: 'pacing',
    title: '🔵 全链已覆盖',
    text: '五段结构已走通。观察对方核实次数与剩余警惕，考虑收尾而不是加码。',
    ...(detailed ? { detailed: `本局已推进 ${covered.size} 个阶段、${session.turns} 轮。连续 normal 反应 3 次即判定得手。` } : {}),
  };
}
