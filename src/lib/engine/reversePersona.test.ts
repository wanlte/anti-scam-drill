// src/lib/engine/reversePersona.test.ts
import { describe, expect, it } from 'vitest';
import { CIVILIAN_PERSONAS, createReverseSession } from './reverse';
import { REVERSE_SCENARIOS } from '@/data/reverseScenarios';
import { CIVILIAN_PERSONAS as DATA_CIVILIANS } from '@/data/personas';

// 契约：engine 数值层与 data 展示层靠 id 对齐，两套 id 集合必须一致；
// 任何非法 personaId（Bug① 的 'student'、Bug② 的 'office-oldzhou' 等）都要被本文件拦住。

describe('reverse 身份合法性契约', () => {
  const engineIds = CIVILIAN_PERSONAS.map(p => p.id).sort();
  const dataIds = DATA_CIVILIANS.map(p => p.id).sort();

  it('engine 与 data 两套 CivilianPersona id 完全对齐', () => {
    expect(engineIds).toEqual(dataIds);
  });

  it('createReverseSession 缺省 personaId 是合法 civilian id（Bug①回归锁）', () => {
    const s = createReverseSession();
    expect(engineIds).toContain(s.personaId);
    // 非法的 'student' 会命中 CIVILIAN_PERSONAS[0] 兜底，但契约要求默认就是精确命中
    expect(s.personaId).toBe('student-mei');
  });

  it('createReverseSession 显式传非法 id 时原样保留（不静默吞掉，由上层保证合法）', () => {
    const s = createReverseSession('refund', undefined, 'not-a-persona');
    expect(s.personaId).toBe('not-a-persona');
  });

  it('每条反转剧本的 civilianRecommend 都是合法 civilian id（Bug②回归锁）', () => {
    for (const sc of REVERSE_SCENARIOS) {
      expect(engineIds, `剧本 ${sc.id} 的 civilianRecommend='${sc.civilianRecommend}' 不存在`).toContain(sc.civilianRecommend);
    }
  });
});
