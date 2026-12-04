import { describe, it, expect } from 'vitest';
import { runTurnLocal } from '@/lib/engine/turn';
import { getScenario } from '@/data/scenarios';

describe('state machine paths', () => {
  const scenarioId = 'advisor-emergency';

  it('顺从到底 → 推进到末节点后 terminal=true', async () => {
    const scenario = getScenario(scenarioId);
    expect(scenario).toBeTruthy();
    if (!scenario) return;

    let nodeIdx = 0;
    let terminal = false;
    const replies = ['好的老师', '我来看看', '嗯嗯', '好我知道了', '已经做了'];
    let turns = 0;
    while (turns < 10) {
      const result = await runTurnLocal(scenarioId, replies[turns % replies.length], nodeIdx);
      nodeIdx = result.nextNodeIndex;
      terminal = result.isTerminal;
      turns++;
      if (terminal) break;
    }
    expect(terminal).toBe(true);
    expect(turns).toBeGreaterThanOrEqual(2);
    expect(nodeIdx).toBeGreaterThanOrEqual(scenario.nodes.length - 1);
  });

  it('用户连续拒绝 → 提前 terminal', async () => {
    let nodeIdx = 0;
    const result1 = await runTurnLocal(scenarioId, '不，我拒绝', nodeIdx);
    nodeIdx = result1.nextNodeIndex;
    expect(result1.isTerminal).toBe(true);
    // reject 跳到终点
    expect(nodeIdx).toBeGreaterThanOrEqual(4);
  });

  it('intent 分类正确', async () => {
    const { classifyIntent } = await import('@/lib/engine/turn');
    expect(classifyIntent('不')).toBe('reject');
    expect(classifyIntent('我拒绝')).toBe('reject');
    expect(classifyIntent('这听起来不对劲')).toBe('normal');
    expect(classifyIntent('该怎么办')).toBe('help');
    expect(classifyIntent('')).toBe('normal');
  });
});
