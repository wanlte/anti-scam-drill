import type { ContextMemory } from './types';
import type { CaseStageId } from '@/data/cases/types';
import type { SignalId } from '@/lib/types';

// ========= 槽位模板 =========

export interface SlotTemplate {
  template: string;
  slots: {
    /**
     * 候选实体。优先选用户这轮真的说过的那个，
     * 这样"你别告诉我室友"这类台词才能跟上一句"我室友说你是骗子"接得上。
     */
    entity?: string[];
    action?: string[];
  };
  /**
   * 限定生效场景。
   *
   * 同一句用户话语在不同场景下必须有不同的接法：用户说"我要找警察核实"，
   * 冒充导师的骗子该说"你这孩子我还能骗你"，冒充客服的才可能说"我给您工号"。
   * 不限定场景的话，导师场景会冒出"我这边就是警察的"，身份当场崩掉。
   *
   * 约束：含 {entity} 的模板必须显式限定场景（身份词一定与场景绑定）；
   * 只有纯 {action} 的模板可以省略，因为"没钱/已经转了"这类动作词跨场景通用。
   */
  scenarioIds?: string[];
}

// ========= 对话策略 =========

export interface DialogueStrategy {
  id: string;
  label: string;
  applicableStages: CaseStageId[];
  condition: (memory: ContextMemory) => boolean;
  templates: string[];
  signals: SignalId[];
  slotTemplates?: SlotTemplate[];
}

/** 从候选里挑一个用户真的提到过的；都没提过返回 null */
function pickMentioned(candidates: string[] | undefined, userText: string): string | null {
  if (!candidates || candidates.length === 0) return null;
  const hit = candidates.find(c => userText.includes(c));
  return hit ?? null;
}

/**
 * 填充槽位模板。
 * 槽位值只从"用户真的说过的词"里取——取不到就返回 null，
 * 由调用方降级到别的台词。宁可不说，也不要硬填一个跟用户无关的词。
 */
export function fillSlots(
  template: string,
  slots: { entity?: string[]; action?: string[] },
  memory: ContextMemory
): string | null {
  let result = template;
  // 用户最近一句 + 提取出的实体，一起当作"他说过的词"的检索范围
  const haystack = `${memory.lastUserText ?? ''} ${(memory.keyEntities ?? []).join(' ')}`;

  if (template.includes('{entity}')) {
    const entity = pickMentioned(slots.entity, haystack);
    if (entity === null) return null;
    result = result.split('{entity}').join(entity);
  }

  if (template.includes('{action}')) {
    const action = pickMentioned(slots.action, haystack);
    if (action === null) return null;
    result = result.split('{action}').join(action);
  }

  return result;
}

/**
 * 逐个尝试槽位模板，返回第一个能填满、场景匹配且"没说腻"的；都不行返回 null。
 *
 * 为什么不能"全重复时退回一句重复的"：
 * 槽位模板换的只是词（"您现在挂电话" → "您现在报警"），句式完全一样。
 * 一旦本轮接话被同一个模板卡住、又只有这一个候选，退回重复句就等于
 * 绕过判重——用户会看到连续两轮同一个句式，机器感立刻暴露。
 * 宁可这里返回 null，让调用方降级到场景台词/处境台词/策略模板，
 * 也比硬说一句刚说过的话好。
 */
export function fillFirstSlotTemplate(
  slotTemplates: SlotTemplate[] | undefined,
  memory: ContextMemory,
  scenarioId?: string,
  avoidReplies: string[] = [],
): string | null {
  if (!slotTemplates || slotTemplates.length === 0) return null;
  for (const st of slotTemplates) {
    // 限定了场景的模板，场景不匹配就跳过（不冒险破坏角色身份）
    if (st.scenarioIds && st.scenarioIds.length > 0) {
      if (!scenarioId || !st.scenarioIds.includes(scenarioId)) continue;
    }
    const filled = fillSlots(st.template, st.slots, memory);
    if (filled === null) continue;
    if (!isRepeat(filled, avoidReplies)) return filled;
  }
  return null;
}

/**
 * 判断一句台词是否"本质上刚说过"。
 *
 * 只比对全文不够：同一模板换个槽位词（"您现在挂电话" → "您现在报警"）
 * 全文不同但句式一模一样，连续两轮出现照样像机器人。
 *
 * 用最长公共子序列占比来判断：换一个词只影响局部，
 * 但整体重合度会很高（这两句达到 90%+）；而不同模板的台词即使主题相近，
 * 重合度通常低于一半。阈值取 0.7，宁可偶尔放过，也不要误杀正常换句。
 */
export function isRepeat(line: string, said: string[]): boolean {
  if (said.includes(line)) return true;
  const body = (s: string) => s.replace(/[\s，。？！…、；：""''（）]/g, '');
  const a = body(line);
  if (a.length < 6) return said.some(p => body(p) === a);

  return said.some(prev => {
    const b = body(prev);
    if (b.length < 6) return b === a;
    return similarity(a, b) >= 0.7;
  });
}

/** 最长公共子序列长度 / 较长串长度，衡量两句的"同源程度" */
function similarity(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  // 只保留两行的滚动数组，避免为长句分配二维表
  let prev = new Array<number>(n + 1).fill(0);
  let cur = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      cur[j] = a[i - 1] === b[j - 1]
        ? prev[j - 1] + 1
        : Math.max(prev[j], cur[j - 1]);
    }
    [prev, cur] = [cur, prev];
  }
  return prev[n] / Math.max(m, n);
}

/**
 * 从策略中选择台词
 * 优先尝试 slotTemplates（condition 满足且能完全填充时）
 * 降级到常规 templates 池（确定性选择）
 */
export function pickDialogue(
  strategy: DialogueStrategy,
  memory: ContextMemory,
  scenarioId?: string,
): string {
  // 尝试槽位模板
  if (strategy.slotTemplates && strategy.slotTemplates.length > 0) {
    const conditionMet = strategy.condition(memory);
    if (conditionMet) {
      const filled = fillFirstSlotTemplate(strategy.slotTemplates, memory, scenarioId);
      if (filled !== null) return filled;
    }
  }

  // 降级到常规池
  const { templates } = strategy;
  if (templates.length === 0) {
    return '';
  }
  // 使用确定性选择：基于 turnCount 取模
  const index = memory.turnCount % templates.length;
  return templates[index];
}
