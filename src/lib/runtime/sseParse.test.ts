import { describe, it, expect } from 'vitest';
import { parseSSEChunk } from './sseParse';

describe('parseSSEChunk · SSE data 归一化', () => {
  it('解析带引号的 JSON 字符串 chunk', () => {
    // 服务端 serializeSSE('scammer_chunk', '你好') 产出 data: "你好"
    expect(parseSSEChunk('"你好"')).toBe('你好');
  });

  it('逐块解析后可直接拼接成完整台词，不带引号碎片', () => {
    const chunks = ['"你好"', '"，我是"', '"客服"'];
    expect(chunks.map(parseSSEChunk).join('')).toBe('你好，我是客服');
  });

  it('处理 JSON 转义字符（换行、引号）', () => {
    expect(parseSSEChunk('"他说\\"转钱\\"\\n然后挂了"')).toBe('他说"转钱"\n然后挂了');
  });

  it('非 JSON 的裸文本原样返回，降级不丢字', () => {
    expect(parseSSEChunk('裸文本chunk')).toBe('裸文本chunk');
  });

  it('合法 JSON 但不是字符串（对象/数字）时原样返回', () => {
    expect(parseSSEChunk('{"signal":"urgency"}')).toBe('{"signal":"urgency"}');
    expect(parseSSEChunk('123')).toBe('123');
  });

  it('空字符串安全返回', () => {
    expect(parseSSEChunk('')).toBe('');
  });
});
