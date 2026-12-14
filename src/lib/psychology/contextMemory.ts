import type { ContextMemory } from './types';

/**
 * 创建空的上下文记忆对象
 */
export function createEmptyMemory(): ContextMemory {
  return {
    lastUserText: '',
    keyEntities: [],
    emotionalKeywords: [],
    turnCount: 0,
    recentReplies: [],
  };
}

/**
 * 从用户文本中提取金额实体（如 "5000元"、"3万"）
 */
export function extractEntities(text: string): string[] {
  const entities: string[] = [];

  // 金额：数字 + 单位
  const amountMatches = text.match(/(\d+(?:\.\d+)?)\s*(元|块|万|美元|美金)/g);
  if (amountMatches) {
    entities.push(...amountMatches);
  }

  // 身份关键词
  const identityKeywords = [
    '客服', '警察', '银行', '公安', '法院', '检察官',
    '老师', '领导', '经理', '主管', '工作人员',
    '骗子', '诈骗',
  ];
  for (const keyword of identityKeywords) {
    if (text.includes(keyword)) {
      entities.push(keyword);
    }
  }

  // 状态关键词
  const stateKeywords = [
    '没钱', '手头紧', '没钱了', '余额不足', '借不到',
    '已经转了', '已经付了', '已经投了',
    '没有钱', '钱不够', '周转不开',
  ];
  for (const keyword of stateKeywords) {
    if (text.includes(keyword)) {
      entities.push(keyword);
    }
  }

  return entities;
}

/**
 * 从用户文本中提取情感关键词
 */
export function extractEmotionalKeywords(text: string): string[] {
  const keywords: string[] = [];

  const emotionalPatterns: string[] = [
    '担心', '害怕', '焦虑', '紧张', '恐惧',
    '犹豫', '不确定', '纠结', '矛盾', '迟疑',
    '信任', '相信', '放心', '信赖',
    '怀疑', '不信', '质疑', '警惕', '警觉',
    '着急', '急', '慌', '恐慌',
    '开心', '高兴', '满意', '安心',
    '难过', '伤心', '失望', '后悔',
    '生气', '愤怒', '烦', '郁闷',
  ];

  for (const pattern of emotionalPatterns) {
    if (text.includes(pattern)) {
      keywords.push(pattern);
    }
  }

  return keywords;
}

/**
 * 更新上下文记忆（不可变更新）
 */
export function updateContextMemory(
  memory: ContextMemory,
  userText: string
): ContextMemory {
  return {
    lastUserText: userText,
    keyEntities: extractEntities(userText),
    emotionalKeywords: extractEmotionalKeywords(userText),
    turnCount: memory.turnCount + 1,
    recentReplies: memory.recentReplies ?? [],
  };
}

/**
 * 记录本轮骗子实际说出的台词。
 *
 * 窗口取 6 句：场景台词池通常只有 3~4 句，窗口若比池子短，
 * 同一句刚滑出窗口就会立刻被重新选中（实测相隔 4 轮复读同句）。
 */
export function rememberReply(memory: ContextMemory, reply: string): ContextMemory {
  const prev = memory.recentReplies ?? [];
  return {
    ...memory,
    recentReplies: [...prev, reply].slice(-6),
  };
}
