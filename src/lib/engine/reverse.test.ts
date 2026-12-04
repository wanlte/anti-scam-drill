import { describe, it, expect } from 'vitest';
import { classifyReverseReaction } from '@/lib/engine/reverse';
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
