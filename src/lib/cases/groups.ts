import { EVIDENCE_CASES, type EvidenceCase } from '@/data/cases';
import { SIGNALS } from '@/data/signals';
import type { SignalId } from '@/lib/types';

export interface CaseGroup {
  signal: { id: SignalId; label: string; severity: number };
  cases: EvidenceCase[];
}

/** 按十信号归档真实案例；/cases 与报告页共用同一口径。 */
export function groupCasesBySignal(cases: readonly EvidenceCase[] = EVIDENCE_CASES): CaseGroup[] {
  return SIGNALS.map(sig => ({
    signal: { id: sig.id, label: sig.label, severity: sig.severity },
    cases: cases.filter(c => c.analysis.signalIds.includes(sig.id)),
  }));
}
