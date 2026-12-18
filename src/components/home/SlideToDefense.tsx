'use client';

import { SlideToAction } from './SlideToAction';

/** 防守侧滑动条：默认滑到底进入 /train；演练场封面可指定进入配置页。 */
export function SlideToDefense({ target = '/train' }: { target?: string } = {}) {
  return (
    <SlideToAction
      target={target}
      hintLabel="滑动，进入防守演练"
      doneLabel="已就位，开练 →"
      ariaLabel="滑动进入防守演练"
      liveLabel="防守演练"
      note="滑动或按 Enter 进入 · 你站在被骗者这一侧"
    />
  );
}
