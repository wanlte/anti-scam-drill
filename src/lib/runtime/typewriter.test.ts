import { describe, it, expect } from 'vitest';
import { advanceTypewriter } from './typewriter';

describe('advanceTypewriter · 逐字打字机推进', () => {
  it('每 tick 只推进一个字，且文本是目标的前缀', () => {
    const target = '你好，我是客服';
    const step1 = advanceTypewriter(target, 0);
    expect(step1.revealedLen).toBe(1);
    expect(step1.text).toBe('你');
    expect(step1.caughtUp).toBe(false);

    const step2 = advanceTypewriter(target, step1.revealedLen);
    expect(step2.revealedLen).toBe(2);
    expect(step2.text).toBe('你好');
  });

  it('支持自定义步长', () => {
    const target = '验证码发我一下';
    const step = advanceTypewriter(target, 0, 3);
    expect(step.revealedLen).toBe(3);
    expect(step.text).toBe('验证码');
    expect(step.caughtUp).toBe(false);
  });

  it('到达末尾时被 clamp，不会越界、不会多吐', () => {
    const target = '转账';
    const step = advanceTypewriter(target, 1);
    expect(step.revealedLen).toBe(2);
    expect(step.text).toBe('转账');
    expect(step.caughtUp).toBe(true);

    // 已到末尾再推进：保持不越界
    const beyond = advanceTypewriter(target, 2);
    expect(beyond.revealedLen).toBe(2);
    expect(beyond.text).toBe('转账');
    expect(beyond.caughtUp).toBe(true);
  });

  it('目标为空串时安全返回空，不抛错', () => {
    const step = advanceTypewriter('', 0);
    expect(step.revealedLen).toBe(0);
    expect(step.text).toBe('');
    expect(step.caughtUp).toBe(true);
  });

  it('负的已显示长度被归零，避免异常下标', () => {
    const step = advanceTypewriter('你好', -5);
    expect(step.revealedLen).toBe(1);
    expect(step.text).toBe('你');
  });

  it('目标在生成中被追加：下一 tick 继续往后吐，不重复', () => {
    // 模拟 SSE：先只收到一个字，打字机吐完后等待；随后全文到达，继续往后吐
    const first = advanceTypewriter('先', 0); // revealedLen=1, caughtUp=true
    expect(first.caughtUp).toBe(true);
    const full = '先转账再验证';
    const next = advanceTypewriter(full, first.revealedLen);
    expect(next.text).toBe('先转');
    expect(next.text.startsWith(first.text)).toBe(true);
  });
});
