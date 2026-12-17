import Image from 'next/image';
import { REVERSE_FIELD_COPY as C } from '@/data/marketingCopy';
import { SlideToAttack } from './SlideToAttack';

/** 反转场 hero：左侧黑衣单人素材，右侧留白放滑动条（D6）。 */
export function ReverseHero() {
  return (
    <section
      aria-labelledby="reverse-hero-title"
      className="rf-hero relative overflow-hidden border-b border-[var(--night-line)]"
    >
      <div className="mx-auto grid max-w-5xl items-center gap-8 px-5 py-14 md:grid-cols-[1.05fr_0.95fr] md:py-20">
        <div className="relative aspect-[4/5] w-full max-w-[420px] overflow-hidden rounded-[var(--radius)]">
          <Image
            src="/duel/hero-black.webp"
            alt="黑衣攻击者剪影"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 420px"
            className="object-cover object-top"
          />
        </div>
        <div className="relative z-10">
          <p className="type-eyebrow">{C.heroEyebrow}</p>
          <h1 id="reverse-hero-title" className="type-display mt-4 text-[var(--moon)]">
            {C.heroTitle}
          </h1>
          <p className="type-lead mt-5 max-w-[34ch] text-[var(--moon-dim)]">{C.heroLead}</p>
          <SlideToAttack />
        </div>
      </div>
    </section>
  );
}
