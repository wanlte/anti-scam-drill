// SSE 流式路由（完整模式）。
// 服务端专用：可以读 process.env，禁止任何同构 import。

import { NextRequest } from 'next/server';
import { streamChat, makeEnvOpts } from '@/lib/llm/client';
import { buildScammerPrompt } from '@/lib/llm/prompt';
import { classifyIntent, advanceNode, pickHangupReply } from '@/lib/engine/turn';
import { detectSignalsSync } from '@/lib/detect/index';
import { getScenario } from '@/data/scenarios';
import { assessDefense, stageFromNodeIndex } from '@/lib/engine/defense';
import { getPersona, getDefaultPersona } from '@/data/personas';

interface Body {
  scenarioId: string;
  nodeIndex: number;
  userText: string;
  stays?: number;
  maxTurns?: number;
  personaId?: string;
  learnerId?: string;
  learnerDirection?: string;
  history?: string[];
}

function serializeSSE(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return new Response('invalid JSON', { status: 400 });
  }

  const { scenarioId, nodeIndex, userText, stays = 0, maxTurns = 0, personaId, learnerDirection, history } = body;
  const scenario = getScenario(scenarioId);
  if (!scenario) {
    return new Response('unknown scenario', { status: 404 });
  }

  // 环境检查：优先用客户端 header 传入的 key（settings 面板填的），没传再走服务端 env
  const clientKey = req.headers.get('x-client-api-key');
  const clientBaseUrl = req.headers.get('x-client-base-url');
  const clientModel = req.headers.get('x-client-model');
  const env = makeEnvOpts();
  const merged = {
    ...env,
    apiKey: clientKey || env.apiKey,
    baseUrl: clientBaseUrl || env.baseUrl,
    model: clientModel || env.model,
  };
  if (!merged.apiKey) {
    // 无 Key：客户端自己会降级；这里直接返回错误事件让 orchestrator 捕获
    return new Response(serializeSSE('error', { message: 'no_api_key' }), {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  }

  const intent = classifyIntent(userText);
  const defense = assessDefense(userText);
  const stage = stageFromNodeIndex(nodeIndex, scenario.nodes.length);
  const turnMeta = {
    defense: {
      kind: defense.kind,
      label: defense.label,
      quality: defense.quality,
      feedback: defense.feedback,
    },
    stage,
  };
  const { nextIndex, isTerminal, effectiveNodes } = advanceNode(scenario, nodeIndex, intent, stays, maxTurns);

  // hangup 短路：不调用 LLM，直接用引擎安全收尾句（避免模型输出不可控内容）
  if (intent === 'hangup') {
    const reply = pickHangupReply(userText);
    const detections = detectSignalsSync(reply, 'scammer');
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(serializeSSE('scammer_chunk', reply)));
        controller.enqueue(new TextEncoder().encode(serializeSSE('scammer_done', reply)));
        controller.enqueue(new TextEncoder().encode(serializeSSE('detections', detections)));
        controller.enqueue(
          new TextEncoder().encode(serializeSSE('turn_state', { nextNodeIndex: nextIndex, isTerminal, intent, ...turnMeta })),
        );
        controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  }

  // 准备 prompt（传入四档意图 + 画像 + 对话历史）
  const persona = personaId ? (getPersona(personaId) ?? getDefaultPersona(scenarioId)) : getDefaultPersona(scenarioId);
  const historyText = (history ?? []).join('\n');
  const stageLabels: Record<string, string> = {
    contact: '接触引流', trust: '建立信任', pressure: '施压隔离', request: '资产索取', review: '继续收割/收尾',
  };
  const prompt = buildScammerPrompt(
    scenario, nodeIndex, userText, intent, persona, historyText, effectiveNodes,
    defense.quality, stageLabels[stage] ?? stage, learnerDirection,
  );
  const messages = [
    { role: 'system' as const, content: prompt.system },
    { role: 'user' as const, content: `${prompt.instruction}\n\n用户回复："${userText}"` },
  ];

  const opts = { ...merged, messages, timeoutMs: 10000, temperature: 0.9 };

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        let fullText = '';
        const gen = streamChat(opts);
        for await (const chunk of gen) {
          const piece: unknown = chunk;
          if (typeof piece === 'object' && piece !== null && 'kind' in piece) {
            const kind = (piece as { kind?: unknown }).kind;
            controller.enqueue(encoder.encode(serializeSSE('error', { message: String(kind ?? 'llm error') })));
            controller.close();
            return;
          }
          if (typeof chunk === 'string') {
            fullText += chunk;
            controller.enqueue(encoder.encode(serializeSSE('scammer_chunk', chunk)));
          }
        }

        controller.enqueue(encoder.encode(serializeSSE('scammer_done', fullText)));

        const detections = detectSignalsSync(fullText, 'scammer');
        controller.enqueue(encoder.encode(serializeSSE('detections', detections)));

        controller.enqueue(
          encoder.encode(serializeSSE('turn_state', { nextNodeIndex: nextIndex, isTerminal, intent, ...turnMeta })),
        );

        controller.close();
      } catch (e: unknown) {
        controller.enqueue(
          encoder.encode(serializeSSE('error', { message: e instanceof Error ? e.message : 'unknown' })),
        );
        try { controller.close(); } catch { /* already closed */ }
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
