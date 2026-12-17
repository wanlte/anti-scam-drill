'use client';

import { SlideToAction } from '@/components/home/SlideToAction';
import { REVERSE_FIELD_COPY } from '@/data/marketingCopy';

/** 反转场滑动条：滑到底进入 /reverse（既有反转演练引擎，D1/D8）。 */
export function SlideToAttack() {
  return (
    <SlideToAction
      target="/reverse"
      hintLabel={REVERSE_FIELD_COPY.slideHint}
      doneLabel={REVERSE_FIELD_COPY.slideDone}
      ariaLabel="滑动进入反转演练"
      liveLabel="反转演练"
      note={REVERSE_FIELD_COPY.slideNote}
    />
  );
}
