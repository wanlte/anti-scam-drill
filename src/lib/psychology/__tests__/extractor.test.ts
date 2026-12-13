import { describe, it, expect } from 'vitest';
import { extractEmotionDelta } from '../extractor';

describe('extractEmotionDelta', () => {
  it('信任类关键词增加 trust', () => {
    const delta = extractEmotionDelta('好的，我们相信你');
    expect(delta.trust).toBeGreaterThan(0);
  });

  it('怀疑类关键词降低 trust 并增加 vigilance', () => {
    const delta = extractEmotionDelta('真的吗？我有点怀疑');
    expect(delta.trust).toBeLessThan(0);
    expect(delta.vigilance).toBeGreaterThan(0);
  });

  it('恐惧类关键词增加 fear', () => {
    const delta = extractEmotionDelta('怎么办，来不及了');
    expect(delta.fear).toBeGreaterThan(0);
  });

  it('冷静类关键词降低 fear', () => {
    const delta = extractEmotionDelta('别急，慢慢来');
    expect(delta.fear).toBeLessThan(0);
  });

  it('犹豫类关键词增加 hesitation', () => {
    const delta = extractEmotionDelta('让我想想，不太确定');
    expect(delta.hesitation).toBeGreaterThan(0);
  });

  it('果断类关键词降低 hesitation', () => {
    const delta = extractEmotionDelta('好的行，没问题');
    expect(delta.hesitation).toBeLessThan(0);
  });

  it('警觉类关键词增加 vigilance', () => {
    const delta = extractEmotionDelta('我要核实一下，凭什么');
    expect(delta.vigilance).toBeGreaterThan(0);
  });

  it('金额关键词增加 sunk_cost', () => {
    const delta = extractEmotionDelta('我已经转了5000元了');
    expect(delta.sunk_cost).toBeGreaterThan(0);
  });

  it('空文本返回空 delta', () => {
    const delta = extractEmotionDelta('');
    expect(delta.trust).toBeUndefined();
    expect(delta.fear).toBeUndefined();
    expect(delta.hesitation).toBeUndefined();
    expect(delta.vigilance).toBeUndefined();
    expect(delta.sunk_cost).toBeUndefined();
  });

  it('多信号叠加：同一维度多个模式命中时权重累加', () => {
    const delta = extractEmotionDelta('我真的怀疑，这太不对劲了');
    // trust 应被多个负面模式拉低
    expect(delta.trust).toBeLessThan(0);
  });
});
