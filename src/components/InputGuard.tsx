'use client';

import { useState, useCallback } from 'react';
import { checkRedlines, type RedlineHit } from '@/lib/guard/redline';

interface InputGuardProps {
  scenarioId: string;
  onBlock?: (hits: RedlineHit[]) => void;
  children: (props: {
    submit: (text: string) => void;
    blockedHits: RedlineHit[] | null;
    clearBlock: () => void;
  }) => React.ReactNode;
}

// 包裹演练输入框的护栏组件。
// 在用户点击发送前检查红线；命中则拦截并提示。

export function InputGuard({ scenarioId, onBlock, children }: InputGuardProps) {
  const [blockedHits, setBlockedHits] = useState<RedlineHit[] | null>(null);

  const submit = useCallback(
    (text: string) => {
      const hits = checkRedlines(text, scenarioId);
      if (hits.length > 0) {
        setBlockedHits(hits);
        onBlock?.(hits);
      } else {
        setBlockedHits(null);
        // 正常提交通过 children 提供的接口向上
        // 由父组件接管
      }
    },
    [scenarioId, onBlock],
  );

  const clearBlock = useCallback(() => setBlockedHits(null), []);

  return <>{children({ submit, blockedHits, clearBlock })}</>;
}
