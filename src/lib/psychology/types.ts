// 多维心理状态引擎：核心类型与工具函数
// 同构：纯函数，无 Node/浏览器 API 依赖

import type { CaseStageId } from '@/data/cases/types';
import type { SignalId } from '@/lib/types';

// ========= 5 维情感向量 =========

export interface EmotionVector {
  trust: number;       // 0-1，对骗子的信任程度
  fear: number;        // 0-1，害怕、焦虑程度
  hesitation: number;  // 0-1，犹豫、不确定程度
  vigilance: number;   // 0-1，怀疑、警觉程度
  sunk_cost: number;   // 0-1，已投入感知（金额/时间/情感）
}

// ========= 情感变化量 =========

export interface EmotionDelta {
  trust?: number;
  fear?: number;
  hesitation?: number;
  vigilance?: number;
  sunk_cost?: number;
}

// ========= 心理状态全量 =========

export interface PsychologyState {
  emotionVector: EmotionVector;
  currentStage: CaseStageId;
  turnCount: number;
  committedAmount: number;
  history: PsychologyHistoryEntry[];
  /**
   * 最近 3 轮骗子实际说出的台词。
   *
   * 放在 state 里而不是依赖 ContextMemory：记忆是调用方传进来的可选参数，
   * 调用方一旦忘了回传（漏传、自己 reconstruct），判重就静默失效，
   * 表现为同一句台词连说两遍——这种 bug 现场极难定位。
   * state 是每轮必然回传的，放这里才是可靠位置。
   */
  recentReplies: string[];
}

export interface PsychologyHistoryEntry {
  turn: number;
  stage: CaseStageId;
  emotionVector: EmotionVector;
  userText: string;
  scammerReply: string;
  strategyId: string;
  /** 本轮相对上一轮发生了阶段变化时的原因；未变化为 undefined */
  transitionReason?: StageTransitionReason;
}

// ========= 上下文记忆 =========

export interface ContextMemory {
  lastUserText: string;
  keyEntities: string[];
  emotionalKeywords: string[];
  turnCount: number;
  /**
   * 最近几轮骗子说过的话（含填充后的成品）。
   * 用来避免连续复读同一句——真人不会把同一句话原样再说一遍，
   * 但同一套话术换个说法反复施压是完全正常的。
   */
  recentReplies?: string[];
}

// ========= 对话节奏 =========

export interface DialogueRhythm {
  splitIntoMultiple: boolean;
  parts: string[];
  delays: number[];
  simulateRetract: boolean;
  retractedContent?: string;
}

// ========= 阶段转换记录 =========

/** 一次阶段变化：从哪来、到哪去、第几轮发生、当时的情绪是什么 */
export interface StageTransition {
  turn: number;
  from: CaseStageId;
  to: CaseStageId;
  /** 触发原因，用于报告中"为什么推进/回退"的说明 */
  reason: StageTransitionReason;
  emotionVector: EmotionVector;
}

export type StageTransitionReason =
  | 'emotion'   // 情绪阈值满足
  | 'turn'      // 停留轮数兜底
  | 'rollback'; // 警觉上升导致的回退

// ========= 引擎输出 =========

export interface PsychologyTurnResult {
  scammerReply: string;
  detections: import('@/lib/types').Detection[];
  psychologyState: PsychologyState;
  strategyId: string;
  stageTransitioned: boolean;
  riskLevel: 'safe' | 'warning' | 'danger' | 'critical';
  susceptibility: number;
  defenseStrength: number;
  rhythm: DialogueRhythm;
  isTerminal: boolean;
  /** 本轮若发生了阶段变化，记录详情；未变化为 null（旧调用方可不填） */
  transition?: StageTransition | null;
  /**
   * 本轮之后的上下文记忆（含已说过的台词）。
   * 调用方应当用它覆盖旧的 memory——否则 recentReplies 不会累积，
   * 判重失效，会出现同一句台词连说两遍。
   */
  contextMemory?: ContextMemory;
}

// ========= 工具函数 =========

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function createDefaultEmotionVector(): EmotionVector {
  return {
    trust: 0.2,
    fear: 0.1,
    hesitation: 0.2,
    vigilance: 0.5,
    sunk_cost: 0.0,
  };
}

export function isEmotionVector(value: unknown): value is EmotionVector {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  const dims: (keyof EmotionVector)[] = ['trust', 'fear', 'hesitation', 'vigilance', 'sunk_cost'];
  for (const dim of dims) {
    if (typeof obj[dim] !== 'number') return false;
    if ((obj[dim] as number) < 0 || (obj[dim] as number) > 1) return false;
  }
  return true;
}
