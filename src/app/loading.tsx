import { RouteFallback } from '@/components/ui/RouteFallback';

/** 全局路由加载态：跳转后页面还没就绪时先显示兜底卡片。
 *  加载慢（>4.5s）会自动从「正在打开」升级为「有点慢 → 刷新」，
 *  解决偶发「跳转后没有画面、要刷新才出现」的体验问题。 */
export default function Loading() {
  return <RouteFallback mode="loading" />;
}
