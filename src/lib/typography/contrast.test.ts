import { describe, it, expect } from 'vitest';

function lum(hex: string): number {
  const h = hex.replace('#', '');
  const rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
export function contrast(a: string, b: string): number {
  const l1 = lum(a), l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

describe('#339 浅色次要文字对比度 ≥4.5:1', () => {
  it('正文墨色对页面底', () => expect(contrast('#16151B', '#F4F2EE')).toBeGreaterThanOrEqual(4.5));
  it('次级文字对白卡', () => expect(contrast('#57535F', '#FFFFFF')).toBeGreaterThanOrEqual(4.5));
  it('元信息文字对页面底', () => expect(contrast('#6B6773', '#F4F2EE')).toBeGreaterThanOrEqual(4.5));
  it('浅色链接金对页面底', () => expect(contrast('#8A6314', '#F4F2EE')).toBeGreaterThanOrEqual(4.5));
  it('浅色危险色对页面底', () => expect(contrast('#C4263F', '#F4F2EE')).toBeGreaterThanOrEqual(4.5));
});
