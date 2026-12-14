import { describe, it, expect } from 'vitest';
import { stepReverseSession, createReverseSession } from '../reverse';
import type { DifficultyLevel } from '@/lib/gamification/difficulty';

describe('stepReverseSession with difficulty', () => {
  it('新手难度降低信号敏感度', () => {
    const session = createReverseSession('refund', undefined, 'student-mei');
    const text = '我是客服，你的订单异常需要退款验证';
    
    const easyResult = stepReverseSession(text, session, undefined, 1);
    const hardResult = stepReverseSession(text, session, undefined, 5);
    
    // 新手难度下信号分应该更低（因为权重乘数小）
    expect(easyResult.turn.signalScore).toBeLessThan(hardResult.turn.signalScore);
  });

  it('大师难度提高信号敏感度', () => {
    const session = createReverseSession('refund', undefined, 'student-mei');
    const text = '请提供验证码和银行卡号';
    
    const result = stepReverseSession(text, session, undefined, 5);
    
    // 大师难度下应该更容易触发高级反应
    expect(result.turn.signalScore).toBeGreaterThan(0);
  });

  it('默认难度保持向后兼容', () => {
    const session = createReverseSession('refund', undefined, 'student-mei');
    const text = '你好，我是客服';
    
    const result = stepReverseSession(text, session);
    
    expect(result.turn.signalScore).toBeGreaterThan(0);
    expect(result.session).toBeDefined();
  });

  it('难度影响反应阈值', () => {
    const session = createReverseSession('refund', undefined, 'student-mei');
    const text = '请转账到安全账户';
    
    const easyResult = stepReverseSession(text, session, undefined, 1);
    const hardResult = stepReverseSession(text, session, undefined, 5);
    
    // 高难度下普通人更容易警觉
    const tierOrder = { normal: 0, hesitate: 1, verify: 2, hangup: 3 };
    expect(tierOrder[hardResult.turn.reactionTier]).toBeGreaterThanOrEqual(
      tierOrder[easyResult.turn.reactionTier]
    );
  });
});
