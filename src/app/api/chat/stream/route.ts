// SSE 流式路由（完整模式）。
// 服务端专用：可以读 process.env，禁止任何同构 import。

import { NextRequest } from 'next/server';
import { streamChat, makeEnvOpts } from '@/lib/llm/client';
import { buildScammerPrompt } from '@/lib/llm/prompt';
import { classifyIntent, advanceNode } from '@/lib/engine/turn';
import { detectSignalsSync } from '@/lib/detect/index';
import { getScenario } from '@/data/scenarios';

interface Body {
  scenarioId: string;
  nodeIndex: number;
  userText: string;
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

  const { scenarioId, nodeIndex, userText } = body;
  const scenario = getScenario(scenarioId);
  if (!scenario) {
    return new Response('unknown scenario', { status: 404 });
  }

  // 环境检查
  const env = makeEnvOpts();
  if (!env.apiKey) {
    // 无 Key：客户端自己会降级；这里直接返回错误事件让 orchestrator 捕获
    return new Response(serializeSSE('error', { message: 'no_api_key' }), {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  }

  // 准备 prompt
  const intent = classifyIntent(userText);
  const prompt = buildScammerPrompt(scenario, nodeIndex, userText);
  const history = [
    { role: 'system' as const, content: prompt.system },
    { role: 'user' as const, content: `${prompt.instruction}\n\n用户回复："${userText}"` },
  ];

  const opts = { ...env, messages: history, timeoutMs: 10000 };

  // 生成流
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        let fullText = '';
        const gen = streamChat(opts);
        for await (const chunk of gen) {
          // 返回值是 LLMError | null；如果是对象说明出错了
          if (typeof chunk === 'object' && chunk !== null && 'kind' in chunk) {
            controller.enqueue(encoder.encode(serializeSSE('error', { message: (chunk as any).kind })));
            controller.close();
            return;
          }
          if (typeof chunk === 'string') {
            fullText += chunk;
            controller.enqueue(encoder.encode(serializeSSE('scammer_chunk', chunk)));
          }
        }

        // 生成完毕
        controller.enqueue(encoder.encode(serializeSSE('scammer_done', fullText)));

        // 检测
        const detections = detectSignalsSync(fullText, 'scammer');
        controller.enqueue(encoder.encode(serializeSSE('detections', detections)));

        // 节点推进
        const { nextIndex, isTerminal } = advanceNode(scenario, nodeIndex, intent);
        controller.enqueue(
          encoder.encode(serializeSSE('turn_state', { nextNodeIndex: nextIndex, isTerminal, intent })),
        );

        controller.close();
      } catch (e: any) {
        controller.enqueue(
          encoder.encode(serializeSSE('error', { message: e?.message ?? 'unknown' })),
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
