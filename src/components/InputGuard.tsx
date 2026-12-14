'use client';

import { useState, useCallback } from 'react';
import { AlertTriangle } from 'lucide-react';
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
//
// 本组件自身不产生布局，只通过 children 把状态交给输入框。
// 命中提示请用下方 RedlineNotice 渲染——它统一走警示语义色，
// 不在各处自己拼一套红黄。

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

// 红线命中提示条：赭石左侧竖线 + 淡底，不用整块高饱和背景。
// 它提示的是"这句话不能发"，不是错误——所以用警示色而不是朱红。
export function RedlineNotice({
  hits,
  onClear,
}: {
  hits: RedlineHit[] | null;
  onClear?: () => void;
}) {
  if (!hits || hits.length === 0) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 border-l-2 border-l-warning bg-warning-soft px-3 py-2.5"
    >
      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
      <div className="min-w-0 flex-1">
        <div className="text-[12px] font-medium leading-snug text-warning">
          这句话包含演练不允许出现的内容
        </div>
        <p className="mt-1 text-[11.5px] leading-[1.7] text-foreground/75">
          命中 {hits.length} 条红线。换一种说法继续——演练只练应对，不提供可用的作案话术。
        </p>
      </div>
      {onClear && (
        <button
          onClick={onClear}
          className="shrink-0 rounded-tag px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground transition-colors hover:text-foreground"
        >
          知道了
        </button>
      )}
    </div>
  );
}
