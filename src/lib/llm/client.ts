// OpenAI 兼容客户端（豆包 Ark / 任何兼容端点）。
// 同构：Node 和浏览器都能用（只用 fetch，不用 Node 专用 API）。
// 任何失败都返回判别式结果，绝不 throw 到 UI。

export type LLMError =
  | { kind: 'network'; message: string }
  | { kind: 'timeout'; message: string }
  | { kind: 'api'; status: number; message: string }
  | { kind: 'parse'; message: string }
  | { kind: 'no_key' };

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface StreamOpts {
  apiKey: string;
  baseUrl: string;
  model: string;
  messages: ChatMessage[];
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  maxRetries?: number;
}

const DEFAULT_TIMEOUT = 8000;
const DEFAULT_RETRIES = 1;

// 只在客户端读环境变量（Next.js 通过 NEXT_PUBLIC_ 前缀暴露）
function hasKey(): boolean {
  // 这是运行时判断：服务端会有 process.env.ARK_API_KEY；浏览器看 NEXT_PUBLIC_LLM_ENABLED
  try {
    const isServer =
      typeof process !== 'undefined' &&
      !!(process as unknown as { versions?: { node?: string } }).versions?.node;
    if (isServer) {
      return !!(process.env.ARK_API_KEY && process.env.ARK_BASE_URL && process.env.ARK_MODEL);
    }
  } catch {
    // ignore
  }
  // 客户端：必须显式设置 NEXT_PUBLIC_LLM_ENABLED=true 才启用完整模式
  try {
    return (
      typeof window !== 'undefined' &&
      (window as Window & { __NEXT_PUBLIC_LLM_ENABLED__?: string }).__NEXT_PUBLIC_LLM_ENABLED__ === 'true'
    );
  } catch {
    return false;
  }
}

export function isLLMEnabled(): boolean {
  return hasKey();
}

function getEnv() {
  if (
    typeof process !== 'undefined' &&
    !!(process as unknown as { versions?: { node?: string } }).versions?.node
  ) {
    return {
      apiKey: process.env.ARK_API_KEY ?? '',
      baseUrl: process.env.ARK_BASE_URL ?? '',
      model: process.env.ARK_MODEL ?? '',
    };
  }
  // 浏览器端不应该直接调这个——完整模式下服务端 SSE 才是正确路径
  return { apiKey: '', baseUrl: '', model: '' };
}

// 统一的错误归一
function normalizeError(err: unknown): LLMError {
  if (err instanceof Error && err.name === 'AbortError') {
    return { kind: 'timeout', message: 'LLM call timed out' };
  }
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('enotfound')) {
      return { kind: 'network', message: err.message };
    }
    if (msg.includes('json') || msg.includes('parse')) {
      return { kind: 'parse', message: err.message };
    }
    return { kind: 'network', message: err.message };
  }
  return { kind: 'network', message: 'unknown error' };
}

async function doRequest(opts: StreamOpts): Promise<Response> {
  const { timeoutMs = DEFAULT_TIMEOUT } = opts;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const body = JSON.stringify({
    model: opts.model,
    messages: opts.messages,
    stream: true,
    max_tokens: opts.maxTokens ?? 256,
    temperature: opts.temperature ?? 0.7,
  });

  try {
    const res = await fetch(`${opts.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${opts.apiKey}`,
      },
      body,
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`API ${res.status}: ${text.slice(0, 200)}`);
    }
    return res;
  } finally {
    clearTimeout(timer);
  }
}

// 流式输出：逐 chunk yield 文本
export async function* streamChat(
  opts: StreamOpts,
): AsyncGenerator<string, LLMError | null, void> {
  if (!opts.apiKey) {
    yield '';
    return { kind: 'no_key' };
  }

  let lastErr: LLMError | null = null;
  for (let attempt = 0; attempt <= (opts.maxRetries ?? DEFAULT_RETRIES); attempt++) {
    try {
      const res = await doRequest(opts);
      if (!res.body) {
        lastErr = { kind: 'parse', message: 'no response body' };
        continue;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        // SSE: 每行 "data: {...}"
        const lines = chunk.split('\n');
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const data = line.slice(5).trim();
          if (data === '[DONE]') return null;
          try {
            const obj = JSON.parse(data);
            const content = obj?.choices?.[0]?.delta?.content;
            if (typeof content === 'string' && content.length > 0) {
              yield content;
            }
          } catch {
            // 跳过无法解析的行
          }
        }
      }
      return null; // 成功完成
    } catch (err) {
      lastErr = normalizeError(err);
      if (attempt < (opts.maxRetries ?? DEFAULT_RETRIES)) continue;
    }
  }
  return lastErr;
}

// 非流式、期望返回 JSON（用于模型层检测）
export async function chatJson<T>(opts: StreamOpts): Promise<T | LLMError> {
  if (!opts.apiKey) return { kind: 'no_key' };

  const tryOnce = async (): Promise<T | LLMError> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? DEFAULT_TIMEOUT);
    try {
      const body = JSON.stringify({
        model: opts.model,
        messages: opts.messages,
        stream: false,
        max_tokens: opts.maxTokens ?? 512,
        temperature: opts.temperature ?? 0.1,
        response_format: { type: 'json_object' },
      });
      const res = await fetch(`${opts.baseUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${opts.apiKey}`,
        },
        body,
        signal: controller.signal,
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        return { kind: 'api', status: res.status, message: text.slice(0, 200) };
      }
      const data = await res.json();
      const raw = data?.choices?.[0]?.message?.content;
      if (typeof raw !== 'string') {
        return { kind: 'parse', message: 'no content field' };
      }
      // 去掉可能的 markdown 代码块包裹
      const cleaned = raw.replace(/```(?:json)?\s*/gi, '').replace(/```\s*/g, '').trim();
      return JSON.parse(cleaned) as T;
    } catch (err) {
      return normalizeError(err);
    } finally {
      clearTimeout(timer);
    }
  };

  let result = await tryOnce();
  for (let i = 0; i < (opts.maxRetries ?? DEFAULT_RETRIES); i++) {
    if (isLLMError(result)) {
      result = await tryOnce();
    } else {
      return result as T;
    }
  }
  return result;
}

function isLLMError(value: unknown): value is LLMError {
  return typeof value === 'object' && value !== null && 'kind' in value;
}

export function makeEnvOpts(extra: Partial<StreamOpts> = {}): StreamOpts {
  const env = getEnv();
  return {
    apiKey: env.apiKey,
    baseUrl: env.baseUrl,
    model: env.model,
    messages: [],
    ...extra,
  };
}
