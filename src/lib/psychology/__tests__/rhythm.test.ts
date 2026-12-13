import { describe, it, expect } from 'vitest';
import { computeRhythm } from '../rhythm';

describe('computeRhythm', () => {
  it('短句不拆分（<=30字）', () => {
    const text = '你好';
    const rhythm = computeRhythm(text);
    
    expect(rhythm.splitIntoMultiple).toBe(false);
    expect(rhythm.parts).toHaveLength(1);
    expect(rhythm.parts[0]).toBe(text);
  });

  it('长句拆分为多句（>30字 + 含逗号）', () => {
    const text = '你好，我是客服，有什么可以帮您，请告诉我您的问题，我会尽快为您处理';
    const rhythm = computeRhythm(text);
    
    expect(rhythm.splitIntoMultiple).toBe(true);
    expect(rhythm.parts.length).toBeGreaterThan(1);
    expect(rhythm.delays.length).toBe(rhythm.parts.length);
  });

  it('每句延迟为正数', () => {
    const shortText = '你好';
    const longText = '你好，我是客服，有什么可以帮您，请告诉我您的问题，我会尽快为您处理';
    
    const shortRhythm = computeRhythm(shortText);
    const longRhythm = computeRhythm(longText);
    
    shortRhythm.delays.forEach(delay => {
      expect(delay).toBeGreaterThan(0);
    });
    
    longRhythm.delays.forEach(delay => {
      expect(delay).toBeGreaterThan(0);
    });
  });

  it('长句每句延迟 >= 500', () => {
    const text = '你好，我是客服，有什么可以帮您，请告诉我您的问题，我会尽快为您处理';
    const rhythm = computeRhythm(text);
    
    rhythm.delays.forEach(delay => {
      expect(delay).toBeGreaterThanOrEqual(500);
    });
  });

  it('simulateRetract 为布尔值', () => {
    const text = '你好';
    const rhythm = computeRhythm(text);
    
    expect(typeof rhythm.simulateRetract).toBe('boolean');
    expect(rhythm.simulateRetract).toBe(false);
  });

  it('短句延迟计算公式：1000 + charCount * 30', () => {
    const text = '你好世界';
    const rhythm = computeRhythm(text);
    const expectedDelay = 1000 + text.length * 30;
    
    expect(rhythm.delays[0]).toBe(expectedDelay);
  });

  it('长句延迟计算公式：800 + part.length * 50', () => {
    // 需超过 30 字才触发拆分，且 3 段以内不会触发上限合并
    const text = '您好我是平台客服，请问您现在方便说话吗，请把遇到的具体问题告诉我一下';
    const rhythm = computeRhythm(text);
    expect(text.length).toBeGreaterThan(30);

    const parts = text.split(/[，,]/).filter(p => p.trim());
    expect(parts.length).toBeLessThanOrEqual(3);
    expect(rhythm.parts).toEqual(parts);

    parts.forEach((part, index) => {
      const expectedDelay = 800 + part.length * 50;
      expect(rhythm.delays[index]).toBe(expectedDelay);
    });
  });

  it('最多拆成 3 条，超出部分合并到最后一条', () => {
    // 5 个逗号分段，应被压到 3 条
    const text = '你好，我是客服，有什么可以帮您，请告诉我您的问题，我会尽快为您处理';
    const rhythm = computeRhythm(text);

    expect(rhythm.parts).toHaveLength(3);
    expect(rhythm.delays).toHaveLength(3);

    // 前两条保留原样，最后一条是剩余段落的合并
    const raw = text.split(/[，,]/).filter(p => p.trim());
    expect(rhythm.parts[0]).toBe(raw[0]);
    expect(rhythm.parts[1]).toBe(raw[1]);
    expect(rhythm.parts[2]).toBe(raw.slice(2).join('，'));

    // 合并后文字内容不丢：拼回去应与原文各段（用逗号连接）一致
    expect(rhythm.parts.join('，')).toBe(raw.join('，'));
    expect(rhythm.parts[2]).toContain(raw[raw.length - 1]);
  });
});
