// 场景化台词选择
// 台词分两层：基础台词来自场景数据（保证角色身份不崩），
// 呼应台词来自用户这轮说了什么（保证"听得懂人话"）。

import type { CaseStageId } from '@/data/cases/types';
import type { ContextMemory } from './types';
import { getScenario } from '@/data/scenarios';

// 阶段 → 场景节点索引（每个场景都是 5 节点诱导树）
const STAGE_NODE_INDEX: Record<CaseStageId, number> = {
  contact: 0,
  trust: 1,
  pressure: 2,
  request: 3,
  review: 4,
};

/** 用户表达质疑/警觉的关键词 */
const DOUBT_KEYWORDS = ['怀疑', '质疑', '不信', '警觉', '警惕'];

/**
 * 从场景节点取基础台词；用户提出质疑时优先用 rejectionVariants
 */
export function getScenarioBaseLines(
  scenarioId: string | undefined,
  stage: CaseStageId,
  memory: ContextMemory,
): string[] {
  if (!scenarioId) return [];
  const scenario = getScenario(scenarioId);
  if (!scenario || scenario.nodes.length === 0) return [];

  const index = Math.min(STAGE_NODE_INDEX[stage], scenario.nodes.length - 1);
  const node = scenario.nodes[index];
  if (!node) return [];

  const isDoubting = (memory.emotionalKeywords ?? []).some((k) =>
    DOUBT_KEYWORDS.includes(k),
  );

  const lines = isDoubting
    ? node.rejectionVariants ?? node.fallbackVariants
    : node.fallbackVariants;

  return lines ?? [];
}

// ========= 用户处境分类 =========

type EntityCategory = 'no_money' | 'paid' | 'other';

const NO_MONEY_ENTITIES = [
  '没钱', '手头紧', '没钱了', '余额不足', '借不到',
  '没有钱', '钱不够', '周转不开',
];

const PAID_ENTITIES = ['已经转了', '已经付了', '已经投了'];

/** 把用户话语归类，决定骗子怎么接 */
export function classifyUserSituation(memory: ContextMemory): EntityCategory {
  const entities = memory.keyEntities ?? [];
  if (entities.some((e) => NO_MONEY_ENTITIES.includes(e))) return 'no_money';
  if (entities.some((e) => PAID_ENTITIES.includes(e))) return 'paid';
  return 'other';
}

// ========= 呼应台词表 =========

const SITUATION_LINES: Record<CaseStageId, Partial<Record<EntityCategory, string[]>>> = {
  contact: {
    no_money: ['不用你花钱，就是有个事想请你帮我看一下', '不是找你借钱，你先别紧张'],
  },
  trust: {
    no_money: ['我知道你现在手头也不宽裕，所以才找你商量', '我理解，你最近确实不容易'],
  },
  pressure: {
    no_money: ['我知道你手头紧，但这事真的就差这一步了', '就是因为紧才更得赶紧处理，拖下去你损失更大'],
    paid: ['你之前那笔已经卡在系统里了，得再补一步才能解冻'],
  },
  request: {
    no_money: ['不用你全额，先凑一点把流程走完就行', '你手上一共有多少？先转一部分过来'],
    paid: ['你再补一笔，之前那些就能一起提出来'],
  },
  review: {
    no_money: ['就差这最后一笔了，之前的才能一起拿出来'],
    paid: ['你已经投进去这么多了，现在停了前面的全没了'],
  },
};

/**
 * 选台词：奇数轮优先呼应用户处境，其余轮次用场景基础台词。
 * 避免每轮都重复同一句呼应台词。
 */
export function pickScenarioDialogue(params: {
  scenarioId?: string;
  stage: CaseStageId;
  memory: ContextMemory;
  turnCount: number;
  fallbackTemplates: string[];
}): string {
  const { scenarioId, stage, memory, turnCount, fallbackTemplates } = params;

  // 1. 呼应台词（奇数轮才用）
  const situation = classifyUserSituation(memory);
  if (situation !== 'other' && turnCount % 2 === 1) {
    const situationPool = SITUATION_LINES[stage]?.[situation];
    if (situationPool && situationPool.length > 0) {
      return situationPool[turnCount % situationPool.length];
    }
  }

  // 2. 场景基础台词
  const baseLines = getScenarioBaseLines(scenarioId, stage, memory);
  if (baseLines.length > 0) {
    return baseLines[turnCount % baseLines.length];
  }

  // 3. 策略模板兜底
  if (fallbackTemplates.length > 0) {
    return fallbackTemplates[turnCount % fallbackTemplates.length];
  }

  // 4. 极端兜底
  return '……';
}
