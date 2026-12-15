// src/lib/drill/riskAdvice.test.ts
import { describe, expect, it } from 'vitest';
import { bandAdviceText, GENERIC_BAND_TEXT, selectTrainRiskBand } from './riskAdvice';

const base = { hitSignals: [], nodeProgress: 0, psychStage: null as null | 'contact' | 'trust' | 'pressure' | 'request' | 'review' };

describe('selectTrainRiskBand', () => {
  it('无任何信号、开局 → safe', () => {
    expect(selectTrainRiskBand(base).band).toBe('safe');
  });

  it('非资产信号（authority）中期 → warning，不升 danger', () => {
    expect(selectTrainRiskBand({ ...base, hitSignals: ['authority'], nodeProgress: 0.5 }).band).toBe('warning');
  });

  it('节点进度 ≥0.3 → warning', () => {
    expect(selectTrainRiskBand({ ...base, nodeProgress: 0.35 }).band).toBe('warning');
  });

  it('节点进度 ≥0.6 → danger', () => {
    expect(selectTrainRiskBand({ ...base, nodeProgress: 0.7 }).band).toBe('danger');
  });

  it('心理引擎：pressure 至少 warning，request/review 直接 danger', () => {
    expect(selectTrainRiskBand({ ...base, psychStage: 'pressure' }).band).toBe('warning');
    expect(selectTrainRiskBand({ ...base, psychStage: 'request' }).band).toBe('danger');
    expect(selectTrainRiskBand({ ...base, psychStage: 'review' }).band).toBe('danger');
  });

  it('资产层信号（fund_transfer / otp_or_remote / info_harvest）出现 → critical 一票否决', () => {
    expect(selectTrainRiskBand({ ...base, hitSignals: ['fund_transfer'] }).band).toBe('critical');
    expect(selectTrainRiskBand({ ...base, hitSignals: ['otp_or_remote'], nodeProgress: 0.1 }).band).toBe('critical');
    expect(selectTrainRiskBand({ ...base, hitSignals: ['info_harvest'], nodeProgress: 0.1 }).band).toBe('critical');
  });

  it('取最高档不降级：进度 0.7 + 资产信号 → critical', () => {
    expect(selectTrainRiskBand({ ...base, hitSignals: ['otp_or_remote'], nodeProgress: 0.9, psychStage: 'review' }).band).toBe('critical');
  });
});

describe('bandAdviceText', () => {
  it('场景专属优先', () => {
    expect(bandAdviceText('danger', { danger: '场景红线' })).toBe('场景红线');
  });
  it('缺字段回退通用文案', () => {
    expect(bandAdviceText('danger', { warning: 'x' })).toBe(GENERIC_BAND_TEXT.danger);
  });
  it('空串字段也回退', () => {
    expect(bandAdviceText('critical', { critical: '   ' })).toBe(GENERIC_BAND_TEXT.critical);
  });
});
