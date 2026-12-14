// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { runTurnWithPsychology, createInitialPsychologyState } from '../engine';
import { createEmptyMemory, updateContextMemory } from '../contextMemory';
import { computeSusceptibility } from '../utils';

// 人工验收：把一次完整演练的 12 轮台词全部打印出来，
// 有判断力的人一眼就能看出"像不像真人"。

const DIALOGUES: Record<string, string[]> = {
  'advisor-emergency': [
    '你哪位啊',
    '行吧，什么事',
    '可是我要先跟辅导员核实一下',
    '老师你别急，我打电话问问室友',
    '我真的没钱，这周生活费都快没了',
    '我已经转了800元了',
    '还要转？我怎么觉得不对劲',
    '你到底是谁',
    '我要报警了',
    '你别再找我了',
    '我不信你',
    '我挂电话了',
  ],
  'platform-refund': [
    '什么退款',
    '我没有买东西啊',
    '我要自己打官方客服核实',
    '你们工号多少',
    '我银行卡里没钱',
    '我已经按你说的转了2000',
    '还要验证码？这个不能给吧',
    '我怀疑你是骗子',
    '我要挂电话了',
    '我报警了',
    '真的假的',
    '不聊了',
  ],
};

for (const [scenarioId, lines] of Object.entries(DIALOGUES)) {
  describe(`完整演练轨迹 · ${scenarioId}`, () => {
    it('12 轮台词可读且能收敛', async () => {
      let state = createInitialPsychologyState();
      let memory = createEmptyMemory();
      const log: string[] = [];

      for (let i = 0; i < lines.length; i++) {
        const userText = lines[i];
        const r = await runTurnWithPsychology(state, userText, memory, {
          scenarioId,
          maxTurns: 12,
        });
        const sus = Math.round(computeSusceptibility(r.psychologyState.emotionVector) * 100);
        const flag = r.transition ? ` [${r.transition.from}→${r.transition.to}/${r.transition.reason}]` : '';
        log.push(`T${r.psychologyState.turnCount} ${r.psychologyState.currentStage}${flag} 易受骗${sus}%`);
        log.push(`  用户：${userText}`);
        log.push(`  对方：${r.scammerReply}`);
        state = r.psychologyState;
        memory = updateContextMemory(memory, userText);
        if (r.isTerminal) {
          log.push(`  —— 第 ${r.psychologyState.turnCount} 轮终止`);
          break;
        }
      }

      console.log(`\n========== ${scenarioId} ==========\n` + log.join('\n'));

      expect(state.turnCount).toBeGreaterThan(0);
      // 12 轮内必须收敛，不能无限循环
      expect(state.turnCount).toBeLessThanOrEqual(12);
      // 台词不能出现占位符残留
      expect(log.join('\n')).not.toContain('{entity}');
      expect(log.join('\n')).not.toContain('{action}');
    });
  });
}
