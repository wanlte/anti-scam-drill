'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { pickRandomScenarioId } from '@/data/scenarios';

// 随机盲抽：进入 /train 时不指定场景，由客户端随机分配后静默跳转。
// 跳转后的 URL 虽带 scenario 参数，但界面全程不显示场景名称，
// 只有演练结束的报告页才会揭晓——这是"盲抽"的核心：消除提前知道剧情的确定性。

export function RandomAssign({ personaId }: { personaId?: string }) {
  const router = useRouter();

  useEffect(() => {
    const id = pickRandomScenarioId();
    const personaQuery = personaId ? `&persona=${encodeURIComponent(personaId)}` : '';
    router.replace(`/train?scenario=${id}&blind=1${personaQuery}`);
  }, [router, personaId]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <div className="text-sm text-neutral-500 mb-3">正在为你随机分配场景…</div>
      <div className="text-xs text-neutral-400">场景内容在演练结束后才会揭晓</div>
    </div>
  );
}
