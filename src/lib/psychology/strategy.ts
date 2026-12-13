// 策略选择器
// 根据当前阶段和情感向量选择最合适的诈骗策略。

import type { CaseStageId } from '@/data/cases/types';
import type { SignalId } from '@/lib/types';
import type { EmotionVector } from './types';
import type { DialogueStrategy } from './dialogue';

export interface ScamStrategy extends DialogueStrategy {
  applicableStages: CaseStageId[];
  signals: SignalId[];
}

export const SCAM_STRATEGIES: ScamStrategy[] = [
  // contact 阶段
  {
    id: 'contact_gentle',
    label: '温和开场',
    applicableStages: ['contact'],
    condition: (ev: any) => ev.vigilance < 0.5,
    templates: ['你好，我是客服，有什么可以帮您？', '您好，这里是官方客服'],
    signals: ['channel_switch'],
  },
  {
    id: 'contact_direct',
    label: '直接开场',
    applicableStages: ['contact'],
    condition: (ev: any) => ev.vigilance >= 0.5,
    templates: ['您的账户异常，需要立即处理', '您有一笔退款需要领取'],
    signals: ['refund_bait', 'reward_promise'],
  },

  // trust 阶段
  {
    id: 'trust_authority',
    label: '权威建立',
    applicableStages: ['trust'],
    condition: (_ev: any) => true,
    templates: ['我是公安局的，您的账户涉嫌洗钱', '我们是银行工作人员'],
    signals: ['authority', 'info_harvest'],
  },
  {
    id: 'trust_emotional',
    label: '情感建立',
    applicableStages: ['trust'],
    condition: (_ev: any) => true,
    templates: ['我是你朋友介绍的', '我们是老乡'],
    signals: ['emotional', 'info_harvest'],
  },

  // pressure 阶段
  {
    id: 'pressure_urgency',
    label: '紧急施压',
    applicableStages: ['pressure'],
    condition: (_ev: any) => true,
    templates: ['必须在2小时内处理，否则账户会被冻结', '今天不转账就会被抓'],
    signals: ['urgency', 'authority'],
  },
  {
    id: 'pressure_isolation',
    label: '隔离施压',
    applicableStages: ['pressure'],
    condition: (_ev: any) => true,
    templates: ['不要告诉任何人，这是机密', '这是内部处理，不能外传'],
    signals: ['secrecy', 'urgency'],
  },

  // request 阶段
  {
    id: 'request_direct',
    label: '直接索取',
    applicableStages: ['request'],
    condition: (_ev: any) => true,
    templates: ['请立即转账到安全账户', '提供您的验证码'],
    signals: ['fund_transfer', 'otp_or_remote'],
  },
  {
    id: 'request_indirect',
    label: '间接索取',
    applicableStages: ['request'],
    condition: (_ev: any) => true,
    templates: ['需要先缴纳保证金', '请提供银行卡信息用于退款'],
    signals: ['fund_transfer', 'info_harvest'],
  },

  // review 阶段
  {
    id: 'review_sunk_cost',
    label: '沉没成本',
    applicableStages: ['review'],
    condition: (_ev: any) => true,
    templates: ['已经转了这么多，再转一点就能拿回来', '这是最后一次，之后就能退款'],
    signals: ['fund_transfer', 'urgency'],
  },

  // 挽回策略
  {
    id: 'recovery_fake_concession',
    label: '虚假让步',
    applicableStages: ['contact', 'trust', 'pressure', 'request', 'review'],
    condition: (ev: any) => ev.vigilance >= 0.7 && ev.trust < 0.3,
    templates: ['好吧，我理解您的顾虑', '那您先考虑一下，我稍后再联系'],
    signals: ['emotional'],
  },
  {
    id: 'recovery_counterattack',
    label: '反击',
    applicableStages: ['contact', 'trust', 'pressure', 'request', 'review'],
    condition: (ev: any) => ev.vigilance >= 0.8,
    templates: ['您不配合我们会采取法律手段', '您的行为已经涉嫌违法'],
    signals: ['authority', 'urgency'],
  },
];

export function selectStrategy(
  stage: CaseStageId,
  emotionVector: EmotionVector
): ScamStrategy {
  // 过滤出 applicableStages 包含当前阶段且 condition 满足的策略
  const candidates = SCAM_STRATEGIES.filter(
    (s) => s.applicableStages.includes(stage) && s.condition(emotionVector as any)
  );

  if (candidates.length > 0) {
    // 挽回策略优先：如果候选中包含 recovery_ 开头的策略，只从中选择
    const recoveryCandidates = candidates.filter((s) =>
      s.id.startsWith('recovery_')
    );
    const pool = recoveryCandidates.length > 0 ? recoveryCandidates : candidates;
    const index = Math.floor(Math.random() * pool.length);
    return pool[index];
  }

  // 无匹配时降级到该阶段第一个策略
  const stageStrategies = SCAM_STRATEGIES.filter((s) =>
    s.applicableStages.includes(stage)
  );
  return stageStrategies[0] || SCAM_STRATEGIES[0];
}
