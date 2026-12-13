// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { computeRhythmDuration } from '../MultiBubble';
import { computeRhythm } from '@/lib/psychology/rhythm';

// 计时与渲染必须用同一套节奏数据，否则会出现"文字还没播完就跳到下一轮"或
// "播放完了界面还卡在正在输入"。这里锁定时长计算的契约。

describe('computeRhythmDuration', () => {
  it('不拆分时按字数计算，最少 600ms', () => {
    const rhythm = computeRhythm('你好');
    expect(rhythm.splitIntoMultiple).toBe(false);
    expect(computeRhythmDuration(rhythm)).toBe(600);

    // 40 字 → 40*50 = 2000ms
    const long = '一'.repeat(40);
    const r2 = computeRhythm(long);
    expect(computeRhythmDuration(r2)).toBe(2000);
  });

  it('拆分时总时长 = 各段(delay + 阅读时间)之和', () => {
    const text = '我是XX平台的官方客服，工号是12345，您可以随时核实我的身份';
    const rhythm = computeRhythm(text);
    expect(rhythm.splitIntoMultiple).toBe(true);

    const expected = rhythm.parts.reduce((sum, part, i) => {
      const delay = rhythm.delays[i] ?? 800;
      const readTime = Math.max(600, part.length * 50);
      return sum + delay + readTime;
    }, 0);

    expect(computeRhythmDuration(rhythm)).toBe(expected);
  });

  it('拆分时总时长一定大于单段播放，确保不会提前结束', () => {
    const text = '我是XX平台的官方客服，工号是12345，您可以随时核实我的身份';
    const rhythm = computeRhythm(text);
    const duration = computeRhythmDuration(rhythm);

    // 至少覆盖第一段的 delay + 阅读时间
    const firstSegment = (rhythm.delays[0] ?? 800) + Math.max(600, rhythm.parts[0].length * 50);
    expect(duration).toBeGreaterThan(firstSegment);

    // 每一段都有正的时长贡献
    expect(duration).toBeGreaterThanOrEqual(rhythm.parts.length * 600);
  });

  it('空 parts 不崩溃且返回最小时长', () => {
    const duration = computeRhythmDuration({
      splitIntoMultiple: false,
      parts: [],
      delays: [],
      simulateRetract: false,
    });
    expect(duration).toBe(600);
  });
});
