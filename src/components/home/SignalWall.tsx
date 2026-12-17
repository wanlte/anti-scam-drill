'use client';

import { useMountState } from '@/lib/hooks/useMountState';
import Link from 'next/link';
import { Disclosure } from '@/components/ui/disclosure';
import { Badge } from '@/components/ui/badge';
import { buttonClass } from '@/components/ui/button';
import { loadQuizResults } from '@/lib/quiz/storage';
import { weakestSignal } from '@/lib/quiz/summary';
import { loadHistory } from '@/lib/storage';
import type { SignalId } from '@/lib/types';
import { isLLMEnabled } from '@/lib/llm/client';
import { isConfigured, loadConfig } from '@/lib/settingsStorage';
import { Notice } from '@/components/ui/notice';

export interface WallScenario {
  id: string;
  title: string;
  goal: string;
}

export interface WallGroup {
  signal: {
    id: SignalId;
    label: string;
    layer: string;
    severity: number;
    plainMeaning: string;
    correctAction: string;
  };
  scenarios: WallScenario[];
}

const SEVERITY_LABEL: Record<number, string> = { 1: '弱', 2: '中', 3: '致命' };

interface WallState {
  weakId: SignalId | null;
  lastByScenario: Record<string, number>;
  llmReady: boolean | null;
}

function readWallState(): WallState {
  const llmReady = isLLMEnabled() || isConfigured(loadConfig());
  const pre = loadQuizResults().find(r => r.phase === 'pre') ?? null;
  const weakId = pre ? weakestSignal(pre)?.signalId ?? null : null;
  const map: Record<string, number> = {};
  for (const snap of loadHistory()) {
    if (map[snap.scenarioId] === undefined) map[snap.scenarioId] = snap.turns.length;
  }
  return { weakId, lastByScenario: map, llmReady };
}

export function SignalWall({ groups }: { groups: WallGroup[] }) {
  // 反向演练依赖模型；key 不可用时墙上反向入口置灰并写明原因，正向不受影响。
  const [{ weakId, lastByScenario, llmReady }] = useMountState<WallState>(readWallState, {
    weakId: null,
    lastByScenario: {},
    llmReady: null,
  });

  const items = groups.map(group => {
    const { signal, scenarios } = group;
    const isRec = weakId === signal.id;
    return {
      id: signal.id,
      title: (
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-serif text-base text-[var(--moon)]">{signal.label}</span>
          <Badge tone={signal.severity >= 3 ? 'danger' : signal.severity === 2 ? 'warning' : 'neutral'}>
            {SEVERITY_LABEL[signal.severity] ?? '中'}
          </Badge>
          <span className="text-xs text-[var(--moon-faint)]">
            {signal.layer === 'asset' ? '资产层' : '情绪层'}
          </span>
          {isRec && <Badge tone="gold">推荐</Badge>}
        </span>
      ),
      meta: (
        <span className="flex flex-col gap-0.5">
          <span>{signal.plainMeaning}</span>
          <span className="text-[var(--moon-faint)]">
            {scenarios.length} 个场景 · {signal.correctAction}
          </span>
        </span>
      ),
      content: (
        <div className="flex flex-col gap-3 pb-2">
          {scenarios.length === 0 && (
            <p className="text-sm text-[var(--moon-faint)]">
              这个信号暂时没有独立场景，可先记住上面的正确动作。
            </p>
          )}
          {scenarios.map(s => (
            <div
              key={s.id}
              className="flex flex-col gap-3 rounded-[var(--radius)] border border-[var(--night-line)] bg-[var(--night-1)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-serif text-base text-[var(--moon)]">{s.title}</span>
                  <span className="text-xs text-[var(--moon-faint)]">
                    {signal.label}
                    {lastByScenario[s.id] !== undefined && ` · 上次扛到第 ${lastByScenario[s.id]} 轮`}
                  </span>
                </div>
                <p className="mt-1 text-sm text-[var(--moon-dim)]">{s.goal}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Link
                  href={`/train?scenario=${s.id}`}
                  className={buttonClass({ variant: 'outline', size: 'sm' })}
                >
                  正向演练
                </Link>
                {llmReady === false ? (
                  <span
                    aria-disabled="true"
                    title="反向演练需要先配置模型密钥（设置页）；正向演练不受影响"
                    className={buttonClass({ variant: 'text', size: 'sm' }) + ' cursor-not-allowed opacity-40'}
                  >
                    反向（需配置密钥）
                  </span>
                ) : (
                  <Link href="/reverse" className={buttonClass({ variant: 'text', size: 'sm' })}>
                    反向
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      ),
    };
  });

  return (
    <div className="flex flex-col gap-4">
      {llmReady === false && (
        <Notice tone="warning" title="反向演练暂不可用">
          完整模式需要模型密钥；未配置时反向入口置灰，正向演练与测试卷不受影响，可离线完成。
        </Notice>
      )}
      <Disclosure items={items} />
    </div>
  );
}
