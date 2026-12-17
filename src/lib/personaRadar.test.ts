import { describe, it, expect } from 'vitest';
import { planRadarDraw, radarPoint } from './personaRadar';

describe('planRadarDraw', () => {
  it('空名单：无节点、无目标、锁定角度为两圈', () => {
    const plan = planRadarDraw([], () => 0);
    expect(plan.nodes).toEqual([]);
    expect(plan.targetIndex).toBe(-1);
    expect(plan.lockAtTurn).toBe(720);
  });

  it('节点均匀分布在 0/90/180/270 度', () => {
    const plan = planRadarDraw(['a', 'b', 'c', 'd'], () => 0);
    expect(plan.nodes.map(n => n.angle)).toEqual([0, 90, 180, 270]);
  });

  it('rnd 决定目标，锁定落在第二圈对应角度', () => {
    // 0.6 * 4 = 2.4 → floor = 2 → 目标节点角度 180 → 锁定角度 540
    const plan = planRadarDraw(['a', 'b', 'c', 'd'], () => 0.6);
    expect(plan.targetIndex).toBe(2);
    expect(plan.lockAtTurn).toBe(540);
    expect(plan.nodes[plan.targetIndex].id).toBe('c');
  });

  it('rnd 返回 1 时不越界', () => {
    const plan = planRadarDraw(['a', 'b'], () => 1);
    expect(plan.targetIndex).toBe(1);
  });

  it('单节点：角度 0，锁定角度 360', () => {
    const plan = planRadarDraw(['solo'], () => 0);
    expect(plan.nodes).toEqual([{ id: 'solo', angle: 0 }]);
    expect(plan.lockAtTurn).toBe(360);
  });
});

describe('radarPoint', () => {
  it('0 度指向正上方', () => {
    expect(radarPoint(0, 100, 50)).toEqual({ x: 100, y: 50 });
  });
  it('90 度指向正右方', () => {
    const p = radarPoint(90, 100, 50);
    expect(p.x).toBeCloseTo(150);
    expect(p.y).toBeCloseTo(100);
  });
});
