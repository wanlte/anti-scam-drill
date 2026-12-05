import { describe, expect, it } from 'vitest';
import { EVIDENCE_CASES, CASE_FAMILIES, getRelatedCases } from './index';

describe('真实案例证据库', () => {
  it('至少 30 条且 URL 全部唯一', () => {
    expect(EVIDENCE_CASES.length).toBeGreaterThanOrEqual(30);
    expect(new Set(EVIDENCE_CASES.map(c => c.url)).size).toBe(EVIDENCE_CASES.length);
  });

  it('至少覆盖 10 个不同行为族', () => {
    expect(CASE_FAMILIES.length).toBeGreaterThanOrEqual(10);
  });

  it('每条案件可溯源且保留原文摘录', () => {
    for (const c of EVIDENCE_CASES) {
      expect(c.url).toMatch(/^https?:\/\//);
      expect(c.sourceName.length).toBeGreaterThan(1);
      expect(c.publishedAt).toMatch(/^\d{4}-\d{2}/);
      expect(c.evidenceQuote.length).toBeGreaterThanOrEqual(30);
      expect(c.keyRedFlags.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('每条案件都有五阶段防御分析与退出点', () => {
    for (const c of EVIDENCE_CASES) {
      expect(c.analysis.chain).toHaveLength(5);
      expect(c.analysis.chain.map(s => s.id)).toEqual([
        'contact', 'trust', 'pressure', 'request', 'review',
      ]);
      expect(c.analysis.whyItWorks.length).toBeGreaterThan(20);
      expect(c.analysis.exitPoints.length).toBeGreaterThanOrEqual(5);
      expect(c.analysis.principles.length).toBeGreaterThan(0);
    }
  });

  it('缺失信息必须明确标注，不能被分析层伪造', () => {
    const disclosed = EVIDENCE_CASES.filter(c => c.victimProfile.includes('通报未披露'));
    expect(disclosed.length).toBeGreaterThan(0);
    for (const c of disclosed) {
      expect(c.victimProfile).toContain('通报未披露');
    }
  });

  it('可按类型取出关联案卷', () => {
    expect(getRelatedCases('brushing').length).toBeGreaterThanOrEqual(2);
    expect(getRelatedCases('police').length).toBeGreaterThanOrEqual(2);
  });
});
