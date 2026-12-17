'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Dices } from 'lucide-react';
import { pickRandomScenarioId } from '@/data/scenarios';

// 随机盲抽：进入 /train 时不指定场景，由客户端随机分配后静默跳转。
// 跳转后的 URL 虽带 scenario 参数，但界面全程不显示场景名称，
// 只有演练结束的报告页才会揭晓——这是"盲抽"的核心：消除提前知道剧情的确定性。

export function RandomAssign({ personaId, maxTurns = 0 }: { personaId?: string; maxTurns?: number }) {
  const router = useRouter();

  useEffect(() => {
    const id = pickRandomScenarioId();
    const params = new URLSearchParams();
    params.set('scenario', id);
    params.set('blind', '1');
    if (personaId) params.set('persona', personaId);
    if (maxTurns > 0) params.set('turns', String(maxTurns));
    router.replace(`/train?${params.toString()}`);
  }, [router, personaId, maxTurns]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 md:py-20">
      <div className="mx-auto max-w-md text-center">
        <Dices className="mx-auto h-6 w-6 text-[var(--moon-faint)]" />
        <div className="mt-4 text-[15px]">正在为你抽一个场景…</div>
        <p className="mt-2 text-[12.5px] leading-[1.8] text-muted-foreground">
          抽完不会告诉你抽到的是哪一种
          <br />
          场景内容在演练结束后才会揭晓
        </p>
      </div>
    </div>
  );
}
