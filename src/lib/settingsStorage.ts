// API 设置（Key / Base URL / Model）的 localStorage 持久化。
// 同构：浏览器才真正读写，Node 环境静默 no-op。

export interface LLMConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
}

const KEY = 'anti-scam-drill/llm-config';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadConfig(): LLMConfig {
  if (!isBrowser()) return { apiKey: '', baseUrl: '', model: '' };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as LLMConfig;
  } catch { /* ignore */ }
  return { apiKey: '', baseUrl: '', model: '' };
}

export function saveConfig(cfg: LLMConfig): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cfg));
  } catch { /* quota / privacy mode */ }
}

export function isConfigured(cfg?: LLMConfig): boolean {
  const c = cfg ?? loadConfig();
  return !!(c.apiKey && c.baseUrl && c.model);
}

// 常用预设端点
export const PRESETS: { label: string; baseUrl: string; model: string }[] = [
  { label: '豆包 Ark', baseUrl: 'https://ark.cn-beijing.volces.com/api/v3', model: '' },
  { label: 'OpenAI 兼容', baseUrl: 'https://api.openai.com/v1', model: '' },
  { label: '智谱 AI', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', model: '' },
];
