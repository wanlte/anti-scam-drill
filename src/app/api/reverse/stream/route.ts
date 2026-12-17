// 反转挑战 SSE 路由 — LLM 驱动 AI 普通人
// Server 专用，有 Key 时用 LLM 给"普通人"的自然回应，无 Key 时客户端自动降级静态。
// 和 /api/chat/stream 保持同一设计模式：静默降级不抛错。

import { NextRequest } from 'next/server';
import { streamChat, makeEnvOpts } from '@/lib/llm/client';
import { buildReverseCivilianPrompt, stepReverseSession } from '@/lib/engine/reverse';
import { CIVILIAN_PERSONAS } from '@/lib/engine/reverse';
import type { CaseFamily, CaseStageId } from '@/data/cases/types';

interface Body {
  userText: string;
  /** 前几轮：['骗子话术1', '普通人反应1', '骗子话术2', '普通人反应2'] */
  history: string[];
  /** 受害者画像 id（WP14） */
  civilianPersonaId?: string;
  family?: CaseFamily;
  caseId?: string;
  /** 客户端传来的累计 session（避免 SSE 之间丢状态） */
  session: {
    dangerScore: number;
    normalStreak: number;
    hangupCount: number;
    verifyCount: number;
    turns: number;
    family?: CaseFamily;
    caseId?: string;
    personaId?: string;
    coveredStages?: CaseStageId[];
    trustedStages?: CaseStageId[];
    outcome?: string;
  };
}

function serializeSSE(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

function scoreTier(text: string): string {
  // LLM 输出可能完全偏离我们的档位体系，用简单启发式给 tier
  const t = text.toLowerCase();
  if (/挂了|挂断|报警|我不信|别再打|不需要了|滚/.test(t)) return 'hangup';
  if (/核实|客服电话|官网|查一下|官方|家人|问问/.test(t)) return 'verify';
  if (/嗯|等等|想|让我|不太|有点|感觉|好像/.test(t)) return 'hesitate';
  return 'normal';
}

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return new Response('invalid JSON', { status: 400 });
  }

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
    return new Response(serializeSSE('error', { message: 'no_api_key' }), {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  }

  const previousSession = {
    ...body.session,
    personaId: body.civilianPersonaId ?? body.session.personaId ?? 'student-mei',
    outcome: (body.session.outcome as 'continuing' | 'won' | 'lost' | undefined) ?? 'continuing',
  };
  const staticResult = stepReverseSession(body.userText, previousSession);

  // 2. LLM 只负责生成更自然的 AI 普通人回应（带受害者画像）
  const civilian = CIVILIAN_PERSONAS.find(p => p.id === previousSession.personaId)
    ?? CIVILIAN_PERSONAS[0];
  const { system, instruction } = buildReverseCivilianPrompt(body.history, civilian, previousSession.family);
  const messages = [
    { role: 'system' as const, content: system },
    { role: 'user' as const, content: `${instruction}\n\n对方新说的是："${body.userText}"` },
  ];

  const stream = new ReadableStream({
    async start(controller) {
      try {
        let fullText = '';
        const gen = streamChat({ ...merged, messages, timeoutMs: 8000 });
        for await (const chunk of gen) {
          if (typeof chunk === 'string') {
            fullText += chunk;
            controller.enqueue(
              new TextEncoder().encode(serializeSSE('civilian_chunk', chunk)),
            );
          }
        }

        // 安全兜底：LLM 输出空或过长 → 回退静态句库，避免 UI 空白
        const safeText = fullText.trim().length === 0
          ? staticResult.turn.aiResponse
          : fullText.trim().slice(0, 120);

        controller.enqueue(
          new TextEncoder().encode(serializeSSE('civilian_done', safeText)),
        );

        // 3. 用 LLM 输出覆盖 tier（更真实），重新推进 session 状态
        const tierOverride = scoreTier(safeText);
        const overridden = stepReverseSession(body.userText, previousSession);

        // 用 LLM tier 替换原 tier，但 signals/summary 保留静态引擎的判定
        const finalTurn = {
          ...overridden.turn,
          aiResponse: safeText,
          reactionTier: tierOverride === 'hangup' || tierOverride === 'verify' || tierOverride === 'hesitate'
            ? (tierOverride as 'hangup' | 'verify' | 'hesitate')
            : 'normal',
        };

        controller.enqueue(
          new TextEncoder().encode(serializeSSE('reverse_turn', {
            turn: finalTurn,
            session: overridden.session,
          })),
        );

        controller.close();
      } catch (e: unknown) {
        controller.enqueue(
          new TextEncoder().encode(
            serializeSSE('error', { message: e instanceof Error ? e.message : 'unknown' }),
          ),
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
