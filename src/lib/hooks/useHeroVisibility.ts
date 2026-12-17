'use client';

import { useEffect, useRef, useState } from 'react';

/** 观察首页 hero 是否仍在视口；滚出 hero 后返回 false，供 AppHeader 切浅色。
 *  routeKey 变化时（客户端导航）重绑观察器：AppHeader 在 root layout 中保持挂载，
 *  仅靠 heroId 常量不会重新执行 effect，会导致离开首页后主题卡死。
 *  DOM observer 在 node 环境的 vitest 中不可测，验收走浏览器视觉清单 V3。 */
export function useHeroVisibility(heroId: string, routeKey?: string): boolean {
  const [visible, setVisible] = useState(true);
  const ioRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    // 先断开上一次的观察器，避免路由切换后仍观察已卸载的旧 hero 节点。
    ioRef.current?.disconnect();
    ioRef.current = null;

    const hero = document.getElementById(heroId);
    if (!hero || typeof IntersectionObserver === 'undefined') {
      // 非首页（或不支持 observer）：重置为深色基准态，不 observe。
      // 此处与 useMountState 同属「effect 与浏览器 DOM 外部系统同步」的正当重置，非渲染期派生状态。
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setVisible(true);
      return;
    }

    // 重绑/换页先回到深色基准，再由 observer 回调按实际可见性更新。
    setVisible(true);
    const io = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: '-72px 0px 0px 0px', threshold: 0 },
    );
    ioRef.current = io;
    io.observe(hero);
    return () => {
      io.disconnect();
      if (ioRef.current === io) ioRef.current = null;
    };
  }, [heroId, routeKey]);

  return visible;
}
