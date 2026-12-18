import type { Detection, TurnResult } from '@/lib/types';
import { runTurnLocal } from '@/lib/engine/turn';
import { parseSSEChunk } from './sseParse';
import { isLLMEnabled } from '@/lib/llm/client';
import { isConfigured, loadConfig } from '@/lib/settingsStorage';

// 同构引擎主入口。
// 先尝试 SSE 完整模式，任何静默失败都兜底到 runTurnLocal 降级模式。
// 同构：Node 和浏览器都能调用（fetch 在两边都可用）。

interface OrchestratorOpts {
  scenarioId: string;
  nodeIndex: number;
  userText: string;
  /** 当前节点已连续停留次数（WP12 防守停留机制） */
  stays?: number;
  /** 用户选择的最大轮数（0 = 跟随场景节点数） */
  maxTurns?: number;
  /** 画像 id（WP14 人物画像，缺省用场景默认画像） */
  personaId?: string;
  learnerId?: string;
  learnerDirection?: string;
  /** 对话历史（供 LLM 记住上下文，WP14 人味核心） */
  history?: string[];
  onChunk?: (chunk: string) => void; // SSE 期间实时打字机回调
  signal?: AbortSignal;
}

export async function runTurn(opts: OrchestratorOpts): Promise<TurnResult> {
  const stays = opts.stays ?? 0;
  const maxTurns = opts.maxTurns ?? 0;
  // 快速降级：服务端未配置 key 且本机设置也没有可用凭据 → 直接本地
  const clientCfg = typeof window !== 'undefined' ? loadConfig() : null;
  if (!isLLMEnabled() && !(clientCfg && isConfigured(clientCfg))) {
    return runTurnLocal(opts.scenarioId, opts.userText, opts.nodeIndex, stays, maxTurns);
  }

  // 尝试 SSE
  try {
    const result = await trySSE(opts);
    if (result) return result;
  } catch {
    // SSE 任何异常都静默降级
  }

  return runTurnLocal(opts.scenarioId, opts.userText, opts.nodeIndex, stays, maxTurns);
}


async function trySSE(opts: OrchestratorOpts): Promise<TurnResult | null> {
  // 客户端通过 fetch 调自己的 Next.js SSE 路由
  // 如果用户在 settings 面板填了 API 凭据，通过 header 传进去覆盖服务端 env
  const extraHeaders: Record<string, string> = {};
  try {
    const cfg = typeof window !== 'undefined' ? JSON.parse(window.localStorage.getItem('anti-scam-drill/llm-config') || 'null') : null;
    if (cfg && cfg.apiKey) {
      extraHeaders['x-client-api-key'] = cfg.apiKey;
      if (cfg.baseUrl) extraHeaders['x-client-base-url'] = cfg.baseUrl;
      if (cfg.model) extraHeaders['x-client-model'] = cfg.model;
    }
  } catch { /* ignore */ }

  const res = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...extraHeaders },
    body: JSON.stringify({
      scenarioId: opts.scenarioId,
      nodeIndex: opts.nodeIndex,
      userText: opts.userText,
      stays: opts.stays ?? 0,
      maxTurns: opts.maxTurns ?? 0,
      personaId: opts.personaId,
      learnerId: opts.learnerId,
      learnerDirection: opts.learnerDirection,
      history: opts.history,
    }),
    signal: opts.signal,
  });

  if (!res.ok || !res.body) return null;

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let scammerReply = '';
  let detections: Detection[] = [];
  let finalEvent: Partial<TurnResult> & { nextNodeIndex: number; isTerminal: boolean } | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // 按 \n\n 分割 SSE 事件
    const events = buffer.split('\n\n');
    buffer = events.pop() ?? '';

    for (const evt of events) {
      const lines = evt.split('\n');
      const typeLine = lines.find(l => l.startsWith('event:'));
      const dataLine = lines.find(l => l.startsWith('data:'));
      if (!dataLine) continue;
      const type = typeLine ? typeLine.slice(6).trim() : 'message';
      const data = dataLine.slice(5).trim();
      if (!data) continue;

      try {
        if (type === 'scammer_chunk') {
          // SSE data 是 JSON.stringify 后的字符串，必须解析掉外层引号，
          // 否则逐块累加会得到带引号的碎片段，打字机也会把引号吐给 UI。
          const text = parseSSEChunk(data);
          opts.onChunk?.(text);
          scammerReply += text;
        } else if (type === 'detections') {
          detections = JSON.parse(data);
        } else if (type === 'turn_state') {
          finalEvent = JSON.parse(data);
        } else if (type === 'error') {
          return null; // 服务端报错 → 降级
        }
      } catch {
        // 跳过格式错误的事件
      }
    }
  }

  if (!finalEvent || !scammerReply) return null;

  return {
    scammerReply,
    detections,
    nextNodeIndex: finalEvent.nextNodeIndex,
    isTerminal: finalEvent.isTerminal,
    intent: finalEvent.intent ?? 'normal',
    defense: finalEvent.defense,
    stage: finalEvent.stage,
  };
}
