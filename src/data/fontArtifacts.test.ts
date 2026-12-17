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
  it('body 字体栈：中文正文子集排在通用族之前（I1 回归）', () => {
    const css = readFileSync(path.join(ROOT, 'src/app/globals.css'), 'utf8');
    const body = css.match(/body\s*\{[\s\S]*?\}/);
    expect(body).not.toBeNull();
    const decl = body![0].match(/font-family:\s*([^;]+);/);
    expect(decl).not.toBeNull();
    const stack = decl![1];
    const noto = stack.indexOf("'XuanYi Noto Sans SC'");
    expect(noto).toBeGreaterThan(-1);
    // 中文子集必须早于任何通用族，否则中文字形被系统字体先命中（document.fonts.check 假阳性）
    for (const generic of ['-apple-system', 'system-ui', 'sans-serif']) {
      expect(stack.indexOf(generic)).toBeGreaterThan(noto);
    }
  });
});
