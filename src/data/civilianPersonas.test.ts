import { describe, it, expect } from 'vitest';
import {
  CIVILIAN_PERSONAS,
  getCivilianPersona,
  getAllCivilianPersonas,
} from './personas';
import type { CivilianPersona } from '@/lib/types';

const custom: CivilianPersona = {
  id: 'custom-chen',
  name: '小陈',
  avatar: '🧑',
  profile: '大三学生',
  personality: '谨慎，会先核实',
  watchouts: ['对兼职返利心动'],
  catchphrases: ['我先查查'],
};

describe('普通人画像解析（内置 + 自定义）', () => {
  it('内置 id 命中内置画像', () => {
    expect(getCivilianPersona('student-mei', [custom]).id).toBe('student-mei');
  });

  it('自定义 id 命中注入的自定义画像', () => {
    expect(getCivilianPersona('custom-chen', [custom]).name).toBe('小陈');
  });

  it('未知 id 回退到内置第一个，展示层永不空', () => {
    expect(getCivilianPersona('does-not-exist', [custom]).id).toBe(CIVILIAN_PERSONAS[0].id);
  });

  it('自定义池 = 内置 + 注入，顺序稳定', () => {
    const all = getAllCivilianPersonas([custom]);
    expect(all).toHaveLength(CIVILIAN_PERSONAS.length + 1);
    expect(all[0].id).toBe(CIVILIAN_PERSONAS[0].id);
    expect(all[all.length - 1].id).toBe('custom-chen');
  });

  it('不注入自定义时与既有行为一致', () => {
    expect(getAllCivilianPersonas()).toEqual([...CIVILIAN_PERSONAS]);
  });
});
