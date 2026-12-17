'use client';

import { RouteFallback } from '@/components/ui/RouteFallback';

/** 全局错误边界：路由渲染抛错时显示兜底卡片，主按钮刷新重试，
 *  详情里另给「重新渲染（不刷新）」入口。error/digest 不展示给终端用户。 */
export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  void error;
  return <RouteFallback mode="error" reset={reset} />;
}
