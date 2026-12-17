import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

describe('subset-fonts 产物约定', () => {
  it('提取脚本存在', () => {
    expect(existsSync(path.join(ROOT, 'scripts/subset-fonts.mjs'))).toBe(true);
  });
  it('生成的 @font-face 文件存在且声明三款字体', () => {
    const p = path.join(ROOT, 'src/app/fonts.generated.css');
    expect(existsSync(p)).toBe(true);
    const css = readFileSync(p, 'utf8');
    expect(css).toContain("font-family: 'XuanYi Inter'");
    expect(css).toContain("font-family: 'XuanYi Noto Sans SC'");
    expect(css).toContain("font-family: 'XuanYi Smiley Sans'");
    expect(css).toContain('font-display: swap');
    expect(css).toMatch(/woff2/);
  });
});
