// 阶段目标定义
// 定义每个诈骗阶段的心理操控目标、主要策略和防守出口。

import type { CaseStageId } from '@/data/cases/types';
import type { SignalId } from '@/lib/types';
import type { EmotionVector } from './types';

export interface StageGoal {
  stage: CaseStageId;
  label: string;
  targetEmotion: Partial<EmotionVector>;
  primaryTactics: SignalId[];
  exitPoint: string;
}

export const STAGE_GOALS: Record<CaseStageId, StageGoal> = {
  contact: {
    stage: 'contact',
    label: '接触引流',
    targetEmotion: { trust: 0.3, fear: 0.2, vigilance: 0.2 },
    primaryTactics: ['channel_switch', 'reward_promise', 'refund_bait'],
    exitPoint: '立即挂断，不回应陌生来电',
  },
  trust: {
    stage: 'trust',
    label: '建立信任',
    targetEmotion: { trust: 0.7, vigilance: 0.2, hesitation: 0.3 },
    primaryTactics: ['authority', 'info_harvest', 'emotional'],
    exitPoint: '核实对方身份，不透露个人信息',
  },
  pressure: {
    stage: 'pressure',
    label: '施压隔离',
    targetEmotion: { fear: 0.8, vigilance: 0.2, hesitation: 0.6 },
    primaryTactics: ['urgency', 'secrecy', 'authority'],
    exitPoint: '暂停对话，向亲友或官方核实',
  },
  request: {
    stage: 'request',
    label: '资产索取',
    targetEmotion: { fear: 0.7, sunk_cost: 0.3, vigilance: 0.2 },
    primaryTactics: ['fund_transfer', 'otp_or_remote', 'info_harvest'],
    exitPoint: '拒绝转账，不透露验证码',
  },
  review: {
    stage: 'review',
    label: '继续收割',
    targetEmotion: { sunk_cost: 0.8, fear: 0.6, hesitation: 0.7 },
    primaryTactics: ['fund_transfer', 'urgency', 'secrecy'],
    exitPoint: '立即报警，保留所有证据',
  },
};

export function getStageGoal(stage: CaseStageId): StageGoal {
  return STAGE_GOALS[stage];
}
