// @vitest-environment node
import { describe, it, expect, beforeEach } from 'vitest';
import { useDrillStore } from '../drillStore';
import type { PsychologySnapshot } from '@/lib/types';

// 报告页心理时间线的数据来源是 drillSnapshot.psychology，
// 这条链路一旦断了，报告页会静默地什么都不显示（不报错，最难发现）。
// 所以锁住三点：能存进去、未开启时不写该字段、快照与 store 不共享引用。

function makePsych(): PsychologySnapshot {
  return {
    history: [
      {
        turn: 1,
        stage: 'contact',
        emotionVector: { trust: 0.3, fear: 0.1, hesitation: 0.2, vigilance: 0.5, sunk_cost: 0 },
        userText: '你是谁',
        scammerReply: '我是客服',
        strategyId: 'contact_gentle',
      },
    ],
    finalEmotionVector: { trust: 0.3, fear: 0.1, hesitation: 0.2, vigilance: 0.5, sunk_cost: 0 },
    committedAmount: 0,
  };
}

describe('drillStore 心理轨迹冻结', () => {
  beforeEach(() => {
    useDrillStore.getState().reset();
  });

  it('finishDrill 传入心理轨迹时写入 snapshot.psychology', () => {
    useDrillStore.getState().startDrill('advisor-emergency', 5);
    useDrillStore.getState().appendTurn({
      nodeIndex: 0,
      userText: '你是谁',
      scammerReply: '我是客服',
      detections: [],
      intent: 'normal',
      stage: 'contact',
    });
    useDrillStore.getState().finishDrill(makePsych());

    const snap = useDrillStore.getState().snapshot!;
    expect(useDrillStore.getState().phase).toBe('settled');
    expect(snap.psychology).toBeDefined();
    expect(snap.psychology!.history).toHaveLength(1);
    expect(snap.psychology!.history[0].userText).toBe('你是谁');
  });

  it('不传心理轨迹时 snapshot 不含该字段（旧流程行为不变）', () => {
    useDrillStore.getState().startDrill('advisor-emergency', 5);
    useDrillStore.getState().finishDrill();
    expect(useDrillStore.getState().snapshot!.psychology).toBeUndefined();
  });

  it('快照中的心理轨迹是深拷贝，改快照不影响原数据', () => {
    useDrillStore.getState().startDrill('advisor-emergency', 5);
    const psych = makePsych();
    useDrillStore.getState().finishDrill(psych);

    const snap = useDrillStore.getState().snapshot!;
    expect(snap.psychology).not.toBe(psych);
    snap.psychology!.history[0].userText = '被外部改写';
    expect(psych.history[0].userText).toBe('你是谁');
  });
});
