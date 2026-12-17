import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('..', import.meta.url)); // = <root>/src

function allSourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) allSourceFiles(p, out);
    else if (/\.(ts|tsx)$/.test(name)) out.push(p);
  }
  return out;
}

describe('首页减法：推荐卡与十信号墙已移除', () => {
  it('两个组件文件不存在', () => {
    expect(existsSync(path.join(SRC, 'components/home/SignalWall.tsx'))).toBe(false);
    expect(existsSync(path.join(SRC, 'components/home/HomeRecommendation.tsx'))).toBe(false);
  });

  it('全站源码无 /#wall 或 href="#wall" 死锚点', () => {
    const offenders = allSourceFiles(SRC).filter((f) => {
      // 排除测试文件自身：断言里含 '/#wall' 字面量，扫描它会造成自命中假阳性。
      if (/\.test\.tsx?$/.test(f)) return false;
      const text = readFileSync(f, 'utf8');
      return text.includes('/#wall') || text.includes('href="#wall"');
    });
    expect(offenders).toEqual([]);
  });

  it('首页不再引用被删符号', () => {
    const home = readFileSync(path.join(SRC, 'app/page.tsx'), 'utf8');
    for (const sym of ['SignalWall', 'HomeRecommendation', 'recBySignal', 'dominantSignal', 'WallGroup', 'SCENARIOS', 'SIGNALS']) {
      expect(home).not.toContain(sym);
    }
  });

  it('首页不再有 id="wall" 区块', () => {
    expect(readFileSync(path.join(SRC, 'app/page.tsx'), 'utf8')).not.toContain('id="wall"');
  });
});
