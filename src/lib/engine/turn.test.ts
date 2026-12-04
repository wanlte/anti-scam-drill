import { describe, it, expect, beforeEach } from 'vitest';
import { runTurnLocal, classifyIntent, advanceNode, resetEngine } from '@/lib/engine/turn';
import { getScenario } from '@/data/scenarios';

describe('WP12 四档意图分类', () => {
  it('自然防守反应不再被误杀为终止', () => {
    expect(classifyIntent('不太对吧？')).toBe('defensive');
    expect(classifyIntent('不是，我凭什么转账')).toBe('defensive');
    expect(classifyIntent('不用了吧，我想先核实一下')).toBe('defensive');
    expect(classifyIntent('让我想想，等一下')).toBe('defensive');
    expect(classifyIntent('这听起来不对劲')).toBe('defensive');
  });

  it('明确终止才判 hangup', () => {
    expect(classifyIntent('我挂了')).toBe('hangup');
    expect(classifyIntent('我要报警了')).toBe('hangup');
    expect(classifyIntent('不聊了，别打了')).toBe('hangup');
  });

  it('help 与 normal 边界', () => {
    expect(classifyIntent('该怎么办，给我点提示')).toBe('help');
    expect(classifyIntent('好的老师我知道了')).toBe('normal');
    expect(classifyIntent('')).toBe('normal');
  });
});

describe('WP12 节点停留机制', () => {
  const scenarioId = 'advisor-emergency';
  const scenario = getScenario(scenarioId)!;

  it('defensive 首次：停留不终止，骗子加码', () => {
    const r = advanceNode(scenario, 0, 'defensive', 0);
    expect(r.stayed).toBe(true);
    expect(r.nextIndex).toBe(0);
    expect(r.isTerminal).toBe(false);
  });

  it('同节点第二次 defensive：不再停留，强制推进', () => {
    const r = advanceNode(scenario, 0, 'defensive', 1);
    expect(r.stayed).toBe(false);
    expect(r.nextIndex).toBe(1);
  });

  it('hangup：立即终止且节点不动', () => {
    const r = advanceNode(scenario, 2, 'hangup', 0);
    expect(r.isTerminal).toBe(true);
    expect(r.nextIndex).toBe(2);
  });

  it('末节点任何意图都收尾', () => {
    const last = scenario.nodes.length - 1;
    expect(advanceNode(scenario, last, 'normal', 0).isTerminal).toBe(true);
    expect(advanceNode(scenario, last, 'defensive', 0).isTerminal).toBe(true);
  });
});

describe('WP12 本地回合执行', () => {
  const scenarioId = 'advisor-emergency';

  beforeEach(() => resetEngine());

  it('防守回合返回 rejectionVariants 纯台词，且导演备注不上屏', async () => {
    const result = await runTurnLocal(scenarioId, '不太对吧，我要核实一下', 0, 0);
    expect(result.intent).toBe('defensive');
    expect(result.isTerminal).toBe(false);
    expect(result.nextNodeIndex).toBe(0); // 停留

    const node = getScenario(scenarioId)!.nodes[0];
    const allowed = [...(node.rejectionVariants ?? []), ...node.fallbackVariants];
    expect(allowed).toContain(result.scammerReply);
    // 导演备注绝不能作为台词
    expect(result.scammerReply).not.toBe(node.pressureNote);
  });

  it('hangup 回合立即终止', async () => {
    const result = await runTurnLocal(scenarioId, '我挂了，别再说了', 1, 0);
    expect(result.intent).toBe('hangup');
    expect(result.isTerminal).toBe(true);
    expect(result.scammerReply.length).toBeGreaterThan(0);
  });

  it('混合路径：防守与配合交替，能完整走完 5-7 轮', async () => {
    const scenario = getScenario(scenarioId)!;
    let nodeIdx = 0;
    let stays = 0;
    let terminal = false;
    const inputs = ['老师好', '不太对吧', '为什么要我转账', '好我看看', '等一下让我想想', '行吧'];
    let turns = 0;

    while (turns < 12 && !terminal) {
      const prevNode = nodeIdx;
      const r = await runTurnLocal(scenarioId, inputs[turns % inputs.length], nodeIdx, stays);
      const stayed = r.nextNodeIndex === prevNode && !r.isTerminal;
      nodeIdx = r.nextNodeIndex;
      stays = stayed ? stays + 1 : 0;
      terminal = r.isTerminal;
      turns++;
    }
    expect(terminal).toBe(true);
    expect(nodeIdx).toBe(scenario.nodes.length - 1);
    expect(turns).toBeGreaterThanOrEqual(5);
  });

  it('顺从到底仍可正常收尾', async () => {
    const scenario = getScenario(scenarioId)!;
    let nodeIdx = 0;
    let terminal = false;
    let turns = 0;
    while (turns < 10 && !terminal) {
      const r = await runTurnLocal(scenarioId, '好的我明白了', nodeIdx, 0);
      nodeIdx = r.nextNodeIndex;
      terminal = r.isTerminal;
      turns++;
    }
    expect(terminal).toBe(true);
    expect(nodeIdx).toBe(scenario.nodes.length - 1);
  });
});
