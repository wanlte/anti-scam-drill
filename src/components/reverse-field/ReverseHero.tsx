import Image from 'next/image';
import { REVERSE_FIELD_COPY as C } from '@/data/marketingCopy';
import { SlideToAttack } from './SlideToAttack';

/** 反转场 hero：整张双人对弈图铺满全宽（同演练场比例），右侧暖白遮罩 + 右侧文字分层渐显。 */
export function ReverseHero() {
  return (
    <section
      aria-labelledby="reverse-hero-title"
      className="rf-hero hd lv relative h-[calc(100svh-3.5rem)] min-h-[520px] w-full overflow-hidden border-b border-[var(--night-line)]"
    >
      {/* 整张黑白双人对弈图铺满整宽，按原图比例完整显示，上下都不裁切 */}
      <Image
        src="/hero-duel.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="rf-hero__img object-cover"
      />
      <div className="rf-hero__veil absolute inset-0" />

      {/* 右侧文字：绝对定位覆盖在整图上，四层依次渐显（eyebrow → 标题 → 导语 → 滑动条） */}
      <div className="absolute inset-0 z-10 flex items-center">
        <div className="mx-auto w-full max-w-5xl px-5">
          <div className="ml-auto w-full max-w-[30rem]">
            <p className="rf-reveal type-eyebrow" style={{ animationDelay: '120ms' }}>
              {C.heroEyebrow}
            </p>
            <h1
              id="reverse-hero-title"
              className="rf-reveal type-display mt-4 text-[var(--moon)]"
              style={{ animationDelay: '240ms' }}
            >
              {C.heroTitle}
            </h1>
            <p
              className="rf-reveal type-lead mt-5 max-w-[34ch] text-[var(--moon-dim)]"
              style={{ animationDelay: '360ms' }}
            >
              {C.heroLead}
            </p>
            <div className="rf-reveal" style={{ animationDelay: '480ms' }}>
              <SlideToAttack />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
