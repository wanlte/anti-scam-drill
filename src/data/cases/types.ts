import type { SignalId } from '@/lib/types';

// 原始通报字段：逐字来自公开来源，缺失即"通报未披露"，不做推测补全。
export interface RawCase {
  fraudType: string;
  caseTitle: string;
  sourceName: string;
  url: string;
  publishedAt: string;
  region: string;
  victimProfile: string;
  channel: string;
  hook: string;
  trustTactic: string;
  pressureTactic: string;
  moneyPath: string;
  keyRedFlags: string[];
  officialTip: string;
  evidenceQuote: string;
}

export type CaseFamily =
  | 'brushing'
  | 'shopping'
  | 'investment'
  | 'refund'
  | 'loan_credit'
  | 'police'
  | 'acquaintance'
  | 'travel'
  | 'game'
  | 'romance'
  | 'remote_control'
  | 'offline_cash'
  | 'ai_impersonation'
  | 'job'
  | 'school_fee'
  | 'fan_scam'
  | 'regulator'
  | 'sextortion';

export type InfluencePrinciple =
  | '权威背书'
  | '社会认同'
  | '互惠与小额反馈'
  | '稀缺与机会窗口'
  | '承诺一致与沉没成本'
  | '损失厌恶'
  | '喜好与情感信任'
  | '恐惧与服从'
  | '社会隔离'
  | '即时时间压力';

export type CaseStageId = 'contact' | 'trust' | 'pressure' | 'request' | 'review';

export interface CaseStageAnalysis {
  id: CaseStageId;
  label: string;
  /** 该阶段诈骗者试图完成的心理任务（抽象结构，非操作教程） */
  tactic: string;
  signals: SignalId[];
  /** 这一阶段有效的防守动作 */
  exit: string;
}

export interface CaseAnalysis {
  family: CaseFamily;
  familyLabel: string;
  signalIds: SignalId[];
  needs: string;
  principles: InfluencePrinciple[];
  whyItWorks: string;
  chain: CaseStageAnalysis[];
  exitPoints: string[];
  /** 基于标题措辞的通报状态，不推断具体金额或追回比例 */
  reportStatus: 'interrupted' | 'solved' | 'loss_reported';
}

export interface EvidenceCase extends RawCase {
  id: string;
  analysis: CaseAnalysis;
}
