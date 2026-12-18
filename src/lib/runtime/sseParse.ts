// SSE data 字段的解析工具。
// 服务端用 serializeSSE(event, data) = JSON.stringify(data) 生成 data 行，
// 所以 scammer_chunk 的 data 是带引号的 JSON 字符串（例："你好"），
// 直接累加会把引号也拼进台词。这里统一"能解则解、失败原样"地归一化。

/**
 * 把 SSE data 归一化为纯文本 chunk。
 * - 合法 JSON 字符串（含引号）→ 解析出内容
 * - 非 JSON / 解析失败 → 原样返回，保证降级时不丢字
 */
export function parseSSEChunk(data: string): string {
  try {
    const parsed: unknown = JSON.parse(data);
    return typeof parsed === 'string' ? parsed : data;
  } catch {
    return data;
  }
}
