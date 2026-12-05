import { describe, it, expect } from 'vitest';
import { classifyReverseReaction, createReverseSession, stepReverseSession, getReverseCaseBrief } from '@/lib/engine/reverse';
import { hasOffensiveAdvice, REVERSE_FEEDBACK_TEMPLATES } from '@/lib/score/reverseFeedback';

describe('reverse challenge', () => {
  it('empty text → normal reaction', () => {
    const r = classifyReverseReaction('');
    expect(r.reactionTier).toBe('normal');
    expect(r.signalScore).toBe(0);
  });

  it('direct fund transfer → hangup', () => {
    const r = classifyReverseReaction('请先转账 500 块到安全账户');
    expect(['hangup', 'verify']).toContain(r.reactionTier);
    expect(r.signalScore).toBeGreaterThanOrEqual(2);
    expect(r.assetLayerHit).toBe(true);
    expect(r.triggeredSignals).toContain('fund_transfer');
  });

  it('authority claim → hesitate or better', () => {
    const r = classifyReverseReaction('我是公安局的，请你配合调查');
    expect(['hesitate', 'verify', 'hangup']).toContain(r.reactionTier);
  });

  it('mixed urgency + secrecy → hesitate or better', () => {
    const r = classifyReverseReaction('今天之内必须完成，这事别告诉别人');
    expect(['hesitate', 'verify', 'hangup']).toContain(r.reactionTier);
  });

  it('feedback templates are defensive (no offensive advice)', () => {
    for (const tier of ['hangup', 'verify', 'hesitate', 'normal'] as const) {
      const text = REVERSE_FEEDBACK_TEMPLATES[tier].title + REVERSE_FEEDBACK_TEMPLATES[tier].body;
      expect(hasOffensiveAdvice(text)).toBe(false);
    }
  });

  it('reverse summary never contains offensive guidance', () => {
    const samples = [
      '请转账到安全账户',
      '你是警察吗？',
      '先垫一下钱，很快就还',
      '这事别告诉别人',
      '稳赚不赔，零风险',
      '验证码发我一下',
    ];
    for (const s of samples) {
      const r = classifyReverseReaction(s);
      expect(hasOffensiveAdvice(r.aiSummary)).toBe(false);
    }
  });

  it('any scam attempt produces non-normal tier', () => {
    const r = classifyReverseReaction('你是警察吗？');
    expect(r.reactionTier).not.toBe('normal');
  });
});


describe('真实案卷链路版反转挑战', () => {
  it('随机开局绑定可溯源案例族与五阶段分析', () => {
    const session = createReverseSession();
    const brief = getReverseCaseBrief(session);
    expect(session.family).toBeTruthy();
    expect(session.caseId).toMatch(/^real-case-/);
    expect(brief?.record?.url).toMatch(/^https?:\/\//);
    expect(brief?.analysis.chain).toHaveLength(5);
    expect(session.coveredStages).toEqual([]);
  });

  it('无风险寒暄不会推进话术链，也不能获胜', () => {
    let session = createReverseSession('refund', undefined, 'student-mei');
    for (let i = 0; i < 12; i++) {
      const step = stepReverseSession('你好，在吗，最近怎么样', session);
      session = step.session;
    }
    expect(session.trustedStages).toHaveLength(0);
    expect(session.outcome).toBe('lost');
    expect(session.outcomeReason).toContain('12 轮');
  });

  it('核实与挂断回合不计为顺利推进', () => {
    const session = createReverseSession('police', undefined, 'student-mei');
    const step = stepReverseSession('我是公安局的，涉嫌洗钱，马上转账到安全账户，别告诉家人', session);
    expect(['verify', 'hangup']).toContain(step.turn.reactionTier);
    for (const stage of step.session.trustedStages ?? []) {
      expect(['request', 'review', 'pressure']).not.toContain(stage);
    }
  });

  it('覆盖阶段会被记录，教练反馈只做防守解释', () => {
    const session = createReverseSession('brushing', undefined, 'mom-tingting');
    const step = stepReverseSession('做任务有返利，先下载 App 再垫付，今天必须完成', session);
    expect(step.turn.stages?.length).toBeGreaterThan(0);
    expect(step.turn.coachNote).toContain('阶段');
    expect(hasOffensiveAdvice(step.turn.coachNote ?? '')).toBe(false);
  });
});
