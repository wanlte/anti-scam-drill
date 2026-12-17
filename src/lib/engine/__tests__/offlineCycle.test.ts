import { describe, it, expect } from 'vitest';
import { SCENARIOS, getScenario } from '@/data/scenarios';
import { runTurnLocal } from '../turn';
import { createInitialPsychologyState, runTurnWithPsychology } from '@/lib/psychology/engine';
import { appraiseTurn } from '@/lib/score/appraisal';
import type { SignalId } from '@/lib/types';

// 批次 7：降级路径（无 LLM key）节点图脚本回合跑通完整周期。
describe('降级路径：节点图脚本回合完整周期', () => {
  it('遍历到末节点，TurnVerdict 与 EmotionVector 仍持续产生', async () => {
    const scenario = getScenario(SCENARIOS[0].id);
    expect(scenario).toBeTruthy();
    if (!scenario) return;

    let nodeIndex = 0;
    let stays = 0;
    let turns = 0;
    let terminal = false;
    const verdicts: string[] = [];
    let emotion = createInitialPsychologyState();
    const userText = '这件事我要先核实一下，不会现在转钱';

    // 节点图回合：直到终局或超过上限
    while (!terminal && turns < 20) {
      const result = await runTurnLocal(
        scenario.id,
        userText,
        nodeIndex,
        stays,
        scenario.maxTurns,
      );

      expect(result.scammerReply.length).toBeGreaterThan(0);
      expect(result.intent).toBeTruthy();
      expect(result.stage).toBeTruthy();
      expect(Array.isArray(result.detections)).toBe(true);

      const signals = result.detections.map(d => d.signal) as SignalId[];
      const appraisal = appraiseTurn(userText, signals, { turnIndex: turns });
      expect(['recognized', 'partial', 'neutral', 'complied']).toContain(appraisal.verdict);
      expect(appraisal.reason.length).toBeGreaterThan(0);
      verdicts.push(appraisal.verdict);

      stays = result.nextNodeIndex === nodeIndex ? stays + 1 : 0;
      nodeIndex = result.nextNodeIndex;
      terminal = result.isTerminal;
      turns += 1;
    }

    expect(turns).toBeGreaterThan(0);
    expect(terminal).toBe(true);
    expect(verdicts.length).toBe(turns);

    // 心理引擎同周期仍产生 EmotionVector
    for (let i = 0; i < turns; i += 1) {
      const turn = await runTurnWithPsychology(emotion, userText, undefined, {
        scenarioId: scenario.id,
        maxTurns: scenario.maxTurns,
      });
      expect(turn.scammerReply.length).toBeGreaterThan(0);
      const ev = turn.psychologyState.emotionVector;
      for (const key of ['trust', 'fear', 'hesitation', 'vigilance', 'sunk_cost'] as const) {
        expect(Number.isFinite(ev[key])).toBe(true);
        expect(ev[key]).toBeGreaterThanOrEqual(0);
        expect(ev[key]).toBeLessThanOrEqual(1);
      }
      emotion = turn.psychologyState;
    }
    expect(emotion.turnCount).toBe(turns);
  });
});
