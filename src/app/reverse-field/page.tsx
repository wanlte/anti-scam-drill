import type { Metadata } from 'next';
import { TACTIC_CARDS } from '@/data/tacticCards';
import { ReverseHero } from '@/components/reverse-field/ReverseHero';
import { TacticCarousel } from '@/components/reverse-field/TacticCarousel';
import { ScoreShowcase } from '@/components/reverse-field/ScoreShowcase';
import '@/app/home-interactive.css';
import './reverse-field.css';

export const metadata: Metadata = {
  title: '反转场 · 轮到你当骗子',
  description: '站在骗子那一边，看懂一套话术怎么从开口走到资产层，才知道该在哪一步喊停。',
};

/** 反转场：单路由长滚动三段（hero → 话术 → 成绩），浅色，滑动进入 /reverse（D1/D2/D5）。 */
export default function ReverseFieldPage() {
  return (
    <div className="hd lv pb-8">
      <div className="mx-auto max-w-5xl px-5">
        <ReverseHero />
        <TacticCarousel cards={TACTIC_CARDS} />
        <ScoreShowcase />
      </div>
    </div>
  );
}
