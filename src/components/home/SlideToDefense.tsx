'use client';

import { SlideToAction } from './SlideToAction';

/** 首页防守侧滑动条：滑到底进入 /train。 */
export function SlideToDefense() {
  return (
    <SlideToAction
      target="/train"
      hintLabel="滑动，进入防守演练"
      doneLabel="已就位，开练 →"
      ariaLabel="滑动进入防守演练"
      liveLabel="防守演练"
      note="滑动或按 Enter 进入 · 你站在被骗者这一侧"
    />
  );
}
