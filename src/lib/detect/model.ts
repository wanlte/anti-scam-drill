import type { Detection, SignalId } from '@/lib/types';
import { chatJson, type StreamOpts } from '@/lib/llm/client';
import { DETECT_PROMPT_SYSTEM, buildDetectPrompt } from '@/lib/llm/prompt';

interface ModelDetectionOutput {
  detections: Array<{
    signal: string;
    evidence: string;
    confidence: number;
  }>;
}

const VALID_SIGNAL_IDS = new Set<SignalId>([
  'urgency', 'authority', 'fund_transfer', 'otp_or_remote', 'channel_switch',
  'info_harvest', 'secrecy', 'emotional', 'reward_promise', 'refund_bait',
]);

export async function detectByModel(
  text: string,
  _side: 'scammer' | 'user',
  opts: StreamOpts,
): Promise<Detection[]> {
  if (!opts.apiKey) return [];

  const prompt = buildDetectPrompt(text);
  const result = await chatJson<ModelDetectionOutput>({
    ...opts,
    messages: [
      { role: 'system', content: DETECT_PROMPT_SYSTEM },
      { role: 'user', content: prompt },
    ],
  });

  if ('kind' in result) return []; // LLMError：静默降级

  const detections: Detection[] = [];
  for (const d of result.detections ?? []) {
    const sig = d.signal as SignalId;
    if (!VALID_SIGNAL_IDS.has(sig)) continue;
    detections.push({
      signal: sig,
      source: 'model',
      evidence: (d.evidence ?? '').slice(0, 80),
      turnIndex: -1,
      confidence: Math.min(1, Math.max(0.5, d.confidence ?? 0.7)),
    });
  }
  return detections;
}
