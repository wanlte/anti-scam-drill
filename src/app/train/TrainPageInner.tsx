'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import TrainClient from './TrainClient';
import TrainCover from './TrainCover';
import TrainSetup, { type TrainSetupInitial } from './TrainSetup';
import { RANDOM_SENTINEL } from '@/lib/randomPick';

function paramsFrom(sp: URLSearchParams): Record<string, string> {
  const obj: Record<string, string> = {};
  for (const [k, v] of sp.entries()) obj[k] = v;
  return obj;
}

function TrainRoute() {
  const sp = useSearchParams();
  const router = useRouter();

  const params = paramsFrom(sp);
  // 裸 /train（无任何参数）= 演练场封面门面；带任意演练参数才进入配置/对话流程。
  // 这样顶栏「演练场」入口先看到封面，封面上滑到底才进配置页。
  const isCover = Object.keys(params).length === 0;

  // 已进入流程但缺 scenario → 默认重定向，避免无意义的空配置界面
  useEffect(() => {
    if (!isCover && !sp.get('scenario')) {
      const next = new URLSearchParams(sp);
      next.set('scenario', 'advisor-emergency');
      next.set('blind', '1');
      router.replace(`?${next.toString()}`);
    }
  }, [sp, router, isCover]);

  if (isCover) {
    return <TrainCover />;
  }

  if (params.start === '1') {
    return <TrainClient params={params} />;
  }

  const initial: TrainSetupInitial = {
    scenarioId: params.scenario,
    blind: params.blind === '1',
    learnerId: params.learner,
    personaId: params.persona && params.persona !== RANDOM_SENTINEL ? params.persona : undefined,
    maxTurns: params.turns ? parseInt(params.turns, 10) : 0,
    openPersonaPicker: params.setup === 'persona',
  };

  return <TrainSetup initial={initial} />;
}

export default function TrainPageInner() {
  return (
    <Suspense fallback={null}>
      <TrainRoute />
    </Suspense>
  );
}
