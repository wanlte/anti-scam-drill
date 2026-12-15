// src/lib/randomPick.test.ts
import { describe, expect, it } from 'vitest';
import { RANDOM_SENTINEL, pickRandomId, resolveTrainPersonaId } from './randomPick';
import { getAllScammerPersonas, DEFAULT_PERSONAS } from '@/data/personas';
import { CIVILIAN_PERSONAS } from '@/lib/engine/reverse';

// rnd 工厂：按序吐出给定值
function seqRnd(...vals: number[]): () => number {
  let i = 0;
  return () => vals[i++ % vals.length];
}

describe('pickRandomId', () => {
  it('给定 rnd 序列输出确定', () => {
    expect(pickRandomId(['a', 'b', 'c', 'd'], { rnd: seqRnd(0.0) })).toBe('a');
    expect(pickRandomId(['a', 'b', 'c', 'd'], { rnd: seqRnd(0.99) })).toBe('d');
    expect(pickRandomId(['a', 'b', 'c', 'd'], { rnd: seqRnd(0.5) })).toBe('c');
  });

  it('exclude 生效，且最后一个候选被排除时退回全池', () => {
    expect(pickRandomId(['a', 'b'], { exclude: 'a', rnd: seqRnd(0.99) })).toBe('b');
    expect(pickRandomId(['a'], { exclude: 'a', rnd: seqRnd(0) })).toBe('a');
  });

  it('空名单抛错（配置错误必须炸，不静默）', () => {
    expect(() => pickRandomId([])).toThrow('空名单');
  });
});

describe('两条链路随机池合法性', () => {
  it('20 次抽取演练池：全部命中真实骗子画像 id，且能抽到全部 20 个', () => {
    const ids = getAllScammerPersonas().map(p => p.id);
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const got = resolveTrainPersonaId(RANDOM_SENTINEL, ids);
      expect(ids).toContain(got);
      expect(got).not.toBe(RANDOM_SENTINEL);
      seen.add(got);
    }
    expect(seen.size).toBe(ids.length); // 20 个池成员全可抽中
  });

  it('哨兵值不与任何真实画像 id 冲突', () => {
    expect(getAllScammerPersonas().some(p => p.id === RANDOM_SENTINEL)).toBe(false);
    expect(CIVILIAN_PERSONAS.some(p => p.id === RANDOM_SENTINEL)).toBe(false);
  });

  it('resolveTrainPersonaId 非哨兵原样透传（含 scenario-default）', () => {
    expect(resolveTrainPersonaId('scenario-default', ['a'])).toBe('scenario-default');
    expect(resolveTrainPersonaId('advisor-chen', ['a'])).toBe('advisor-chen');
  });

  it('exclude 场景默认后仍能抽到全部其余画像（盲抽一致性辅助）', () => {
    const ids = getAllScammerPersonas().map(p => p.id);
    const first = DEFAULT_PERSONAS[0].id;
    let allExclude = true;
    for (let i = 0; i < 200; i++) {
      if (resolveTrainPersonaId(RANDOM_SENTINEL, ids, { exclude: first }) === first) allExclude = false;
    }
    expect(allExclude).toBe(true);
  });
});
