'use client';

import { useEffect, useState } from 'react';

/** 观察首页 hero 是否仍在视口；滚出 hero 后返回 false，供 AppHeader 切浅色。
 *  DOM observer 在 node 环境的 vitest 中不可测，验收走浏览器视觉清单。 */
export function useHeroVisibility(heroId: string): boolean {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const hero = document.getElementById(heroId);
    if (!hero || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: '-72px 0px 0px 0px', threshold: 0 },
    );
    io.observe(hero);
    return () => io.disconnect();
  }, [heroId]);

  return visible;
}
