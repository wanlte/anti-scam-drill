// 场景化台词选择
// 台词分两层：基础台词来自场景数据（保证角色身份不崩），
// 呼应台词来自用户这轮说了什么（保证"听得懂人话"）。

import type { CaseStageId } from '@/data/cases/types';
import type { ContextMemory } from './types';
import type { SlotTemplate } from './dialogue';
import { fillFirstSlotTemplate, isRepeat } from './dialogue';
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
 * 用户做出防守动作的迹象。
 *
 * 判断"该不该用质疑应对台词"，不能只看情绪词。
 * 实测踩过坑：用户连续说"我要自己打官方客服核实""你怎么知道我的卡号"
 * "我要报警了"——这是最明确的质疑，但一句情绪词都没有（没说"我怀疑"），
 * 于是被判为"没在质疑"，继续用 fallbackVariants 里的自我介绍，
 * 结果第 4 轮还在说"您好，这里是星辰商城售后"。
 *
 * 防守动作比情绪词更可靠：一个人说要去核实，他就是在质疑。
 */
const DOUBT_ACTIONS = [
  '核实', '报警', '110', '96110', '挂电', '挂断', '不聊', '拉黑',
  '不能给', '不给', '不会转', '不转', '凭什么', '为什么', '怎么知道',
  '不对劲', '假的', '骗子', '查一下', '查过', '官方客服',
];

/** 用户这轮是否在质疑（情绪词或防守动作任一命中） */
function isDoubtingTurn(memory: ContextMemory): boolean {
  const hasEmotion = (memory.emotionalKeywords ?? []).some((k) =>
    DOUBT_KEYWORDS.includes(k),
  );
  if (hasEmotion) return true;
  const text = memory.lastUserText ?? '';
  return DOUBT_ACTIONS.some((a) => text.includes(a));
}

/**
 * 从场景节点取基础台词；用户提出质疑时优先用 rejectionVariants
 *
 * @param turnCount 当前轮数，用于剔除"开场白"——见下方说明
 */
export function getScenarioBaseLines(
  scenarioId: string | undefined,
  stage: CaseStageId,
  memory: ContextMemory,
  turnCount = 0,
): string[] {
  if (!scenarioId) return [];
  const scenario = getScenario(scenarioId);
  if (!scenario || scenario.nodes.length === 0) return [];

  const index = Math.min(STAGE_NODE_INDEX[stage], scenario.nodes.length - 1);
  const node = scenario.nodes[index];
  if (!node) return [];

  const isDoubting = isDoubtingTurn(memory);

  let lines = isDoubting
    ? node.rejectionVariants ?? node.fallbackVariants
    : node.fallbackVariants;

  // contact 节点的第一条台词与 scenario.opening 是同义的开场白
  // （差一个"客服"字样的变体也算）。opening 是渲染首条消息时单独用的，
  // 不进 recentReplies，判重查不到它——聊到第 4 轮突然又把开场白说一遍。
  // 这里直接剔除：开场白只允许在接通那一刻出现一次。
  if (turnCount > 1 && scenario.opening && lines) {
    lines = lines.filter(line => !isRepeat(line, [scenario.opening!]));
  }

  return lines ?? [];
}

// ========= 用户处境分类 =========

export type EntityCategory = 'no_money' | 'paid' | 'other';

const NO_MONEY_ENTITIES = [
  '没钱', '手头紧', '没钱了', '余额不足', '借不到',
  '没有钱', '钱不够', '周转不开',
];

const PAID_ENTITIES = ['已经转了', '已经付了', '已经投了'];

/** 把用户话语归类，决定骗子怎么接 */
export function classifyUserSituation(memory: ContextMemory): EntityCategory {
  const entities = memory.keyEntities ?? [];
  if (entities.some((e) => PAID_ENTITIES.some(p => e.includes(p) || p.includes(e)))) return 'paid';
  if (entities.some((e) => NO_MONEY_ENTITIES.includes(e))) return 'no_money';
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
 * 选台词。原则：场景定"我是谁"，其余定"我怎么接你这句话"。
 * 优先级：
 * 1. 场景限定槽位台词：既贴合角色身份，又接住用户这轮说的具体词（最理想）
 * 2. 处境呼应台词：用户刚说了"没钱/已经转了"，必须接住
 * 3. 场景基础台词：保证角色身份不崩
 * 4. 通用槽位台词：跨场景成立的接话
 * 5. 策略模板兜底
 * 6. 极端兜底
 *
 * 关于"接话不能节流"：
 * 早期版本用 turnCount % 2 限制呼应台词，想避免重复同一句。
 * 但用户在第 2 轮才说出"我没钱"，若因偶数轮被跳过，就等于完全没听见——
 * 这比重复更伤真实感。现在改为：只要用户这轮的处境与上一轮不同，
 * 或这一轮首次出现该处境，就必须接；只有连续多轮都在说同一件事时，
 * 才回到场景台词，避免复读。
 */
export function pickScenarioDialogue(params: {
  scenarioId?: string;
  stage: CaseStageId;
  memory: ContextMemory;
  turnCount: number;
  fallbackTemplates: string[];
  /**
   * 槽位模板，按优先级分组。
   * 第一组是本轮选中策略的槽位；后续组是同阶段其他策略的槽位。
   *
   * 为什么要跨策略找：策略是随机选中的（selectStrategy），
   * 若只认选中的那一个，用户说"我要核实"而恰好抽到"情感建立"策略，
   * 就会完全接不住——把"能不能听懂话"交给一次随机掷骰子，是设计缺陷。
   * 反应速度比"这轮必须用某一种骗子手法"更重要。
   */
  slotTemplateGroups?: SlotTemplate[][];
  /** 上一轮的用户处境，用于判断"刚说的事是否已经回应过" */
  previousSituation?: EntityCategory;
  /**
   * 最近几轮已说过的台词，用于避免复读。
   * 显式传入而不是从 memory 里取：memory 是可选参数，调用方漏传就静默失效。
   */
  saidReplies?: string[];
}): string {
  const { scenarioId, stage, memory, turnCount, fallbackTemplates } = params;
  // 最近说过的台词，用于避免复读
  const said = params.saidReplies ?? memory.recentReplies ?? [];

  // 1. 槽位台词：按分组依次尝试，场景匹配优先
  for (const group of params.slotTemplateGroups ?? []) {
    const line = fillFirstSlotTemplate(group, memory, scenarioId, said);
    if (line !== null) return line;
  }

  const situation = classifyUserSituation(memory);
  const situationLine = pickSituationLine(
    stage,
    situation,
    turnCount,
    params.previousSituation,
    said,
  );
  if (situationLine !== null) return situationLine;

  // 2. 场景基础台词（保证角色身份）
  const baseLines = getScenarioBaseLines(scenarioId, stage, memory, turnCount);
  if (baseLines.length > 0) {
    return pickUnsaid(baseLines, turnCount, said);
  }

  // 3. 通用槽位台词（场景台词缺失时的接话降级）
  for (const group of params.slotTemplateGroups ?? []) {
    const line = fillFirstSlotTemplate(group, memory, undefined, said);
    if (line !== null) return line;
  }

  // 4. 策略模板兜底
  if (fallbackTemplates.length > 0) {
    return pickUnsaid(fallbackTemplates, turnCount, said);
  }

  // 5. 极端兜底
  return '……';
}

/**
 * 从候选池里挑一句没刚说过的。
 * 全说过了就按 turnCount 轮转，至少保证不是每次都是同一句。
 */
function pickUnsaid(pool: string[], turnCount: number, said: string[]): string {
  const fresh = pool.filter(line => !isRepeat(line, said));
  const source = fresh.length > 0 ? fresh : pool;
  return source[turnCount % source.length];
}

/**
 * 挑一句处境呼应台词。
 * 新处境（与上一轮不同）无条件接；同处境连续出现则每两轮接一次，避免复读。
 */
function pickSituationLine(
  stage: CaseStageId,
  situation: EntityCategory,
  turnCount: number,
  previousSituation?: EntityCategory,
  said: string[] = [],
): string | null {
  if (situation === 'other') return null;
  const pool = SITUATION_LINES[stage]?.[situation];
  if (!pool || pool.length === 0) return null;

  const isNewSituation = previousSituation !== situation;
  if (!isNewSituation && turnCount % 2 === 0) return null;

  return pickUnsaid(pool, turnCount, said);
}
