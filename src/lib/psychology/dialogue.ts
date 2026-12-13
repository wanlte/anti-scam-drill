import type { ContextMemory } from './types';
import type { CaseStageId } from '@/data/cases/types';
import type { SignalId } from '@/lib/types';

// ========= 槽位模板 =========

export interface SlotTemplate {
  template: string;
  slots: {
    entity?: string[];
    action?: string[];
  };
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

/**
 * 填充槽位模板
 * 如果模板中没有槽位标记，直接返回原文
 * 如果有槽位但无法完全填充，返回 null
 */
export function fillSlots(
  template: string,
  slots: { entity?: string[]; action?: string[] },
  _memory: ContextMemory
): string | null {
  let result = template;

  // 检查模板中有哪些槽位
  const hasEntitySlot = template.includes('{entity}');
  const hasActionSlot = template.includes('{action}');

  // 如果没有槽位标记，直接返回
  if (!hasEntitySlot && !hasActionSlot) {
    return result;
  }

  // 填充 entity 槽位
  if (hasEntitySlot) {
    const entities = slots.entity ?? [];
    if (entities.length === 0) return null;
    result = result.replace('{entity}', entities[0]);
  }

  // 填充 action 槽位
  if (hasActionSlot) {
    const actions = slots.action ?? [];
    if (actions.length === 0) return null;
    result = result.replace('{action}', actions[0]);
  }

  return result;
}

/**
 * 从策略中选择台词
 * 优先尝试 slotTemplates（condition 满足且能完全填充时）
 * 降级到常规 templates 池（随机选择）
 */
export function pickDialogue(
  strategy: DialogueStrategy,
  memory: ContextMemory
): string {
  // 尝试槽位模板
  if (strategy.slotTemplates && strategy.slotTemplates.length > 0) {
    const conditionMet = strategy.condition(memory);
    if (conditionMet) {
      for (const slotTemplate of strategy.slotTemplates) {
        const filled = fillSlots(slotTemplate.template, slotTemplate.slots, memory);
        if (filled !== null) {
          return filled;
        }
      }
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
