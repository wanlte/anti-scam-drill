import Link from 'next/link';
import Image from 'next/image';
import { Disclosure } from '@/components/ui/disclosure';
import { NightCard } from '@/components/ui/night-card';
import { SlideToDefense } from '@/components/home/SlideToDefense';
import { CaseCarousel } from '@/components/home/CaseCarousel';
import { TipsSearch } from '@/components/home/TipsSearch';
import { HOME_COPY } from '@/data/marketingCopy';
import '@/app/home-interactive.css';

// 演练场门面：对弈大图 + 滑动进入演练 + 真实案例 + 防骗贴士。
// 滑到底进入 ?setup=1 的配置页，由 TrainPageInner 按参数分流。
export default function TrainCover() {
  return (
    <div className="pb-8">
      <section id="home-hero" className="home-hero hd lv relative h-[calc(100svh-3.5rem)] min-h-[520px] w-full overflow-hidden border-b border-[var(--night-line)]">
        <Image
          src="/hero-duel.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="home-hero__img object-cover"
        />
        <div className="home-hero__veil absolute inset-0" />
        {/* 文字绝对定位覆盖在整图上，垂直居中；图片按原始比例完整显示，上下都不裁切 */}
        <div className="absolute inset-0 z-10 flex items-center">
          <div className="mx-auto w-full max-w-5xl px-5">
            <p className="type-eyebrow">{HOME_COPY.heroEyebrow}</p>
            <h1 className="type-display mt-4 max-w-[16ch] text-[var(--moon)]">{HOME_COPY.heroTitle}</h1>
            <p className="type-lead mt-5 max-w-[40ch]">{HOME_COPY.heroLead}</p>
            <SlideToDefense target="/train?setup=1" />
          </div>
        </div>
      </section>

      <div className="hd lv">
      <div className="mx-auto max-w-5xl px-5">
        <section id="cases" className="scroll-mt-20 pt-16">
          <p className="type-eyebrow">{HOME_COPY.casesEyebrow}</p>
          <h2 className="type-h2 mt-2 text-[var(--moon)]">{HOME_COPY.casesTitle}</h2>
          <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-[var(--moon-dim)]">
            精选来自公安通报与权威媒体的真实案例，每张卡是一个典型手法与一句官方提示。悬停暂停，点开可看原始出处。
          </p>
          <div className="mt-6">
            <CaseCarousel />
          </div>
        </section>

        <section id="tips" className="scroll-mt-20 pt-16">
          <p className="type-eyebrow">{HOME_COPY.tipsEyebrow}</p>
          <h2 className="type-h2 mt-2 text-[var(--moon)]">{HOME_COPY.tipsTitle}</h2>
          <p className="tips-lead mt-3 max-w-[64ch] text-sm leading-relaxed text-[var(--moon-dim)]">
            <span className="tips-lead__line">
              <span className="tips-lead__tag">重点</span>
              情绪层 <b className="tips-lead__em">7 条</b>、资产层 <b className="tips-lead__em">3 条</b>，共十格，覆盖最常见的被骗瞬间。
            </span>
            <span className="tips-lead__line">
              <span className="tips-lead__tag">方法</span>
              输入关键词<b className="tips-lead__em">即时筛选</b>，点开命中那格，直接看<b className="tips-lead__em">该怎么做</b>。
            </span>
          </p>
          <TipsSearch />
        </section>

        <section id="about" className="scroll-mt-20 pt-16">
          <NightCard eyebrow={HOME_COPY.aboutEyebrow}>
            <Disclosure
              items={[
                {
                  id: 'position',
                  title: '这个场子是什么，不是什么',
                  content: (
                    <div className="flex flex-col gap-2 text-sm leading-relaxed text-[var(--moon-dim)]">
                      <p>
                        它把一个骗局的瞬间压缩成 3–5 分钟的对话演练：AI 扮演骗子施压，你选怎么回，事后复盘你漏了哪一格信号、哪一步把局面救回来。
                      </p>
                      <p>
                        它不是课程、不是题库背题，也不承诺让你「百毒不侵」。它只做一件事：把识别和应对练成能在压力下做出来的动作。
                      </p>
                    </div>
                  ),
                },
                {
                  id: 'method',
                  title: '怎么练，凭什么说有用',
                  content: (
                    <div className="flex flex-col gap-2 text-sm leading-relaxed text-[var(--moon-dim)]">
                      <p>
                        做一次测试卷（前测）→ 按「最钝的一格」挑场景练 → 练完对照前测看成绩单 → 7 天后再测一次留存。所有分数都是本地算的，数据不出浏览器。
                      </p>
                      <p>
                        话术链、十信号与评分维度都来自可查的反诈通报与公开研究；所有场景与案例页面都标注了来源与日期，未二次核验的会明确标出。
                      </p>
                    </div>
                  ),
                },
                {
                  id: 'evidence',
                  title: '依据与案例库',
                  content: (
                    <p className="text-sm leading-relaxed text-[var(--moon-dim)]">
                      34 条真实案例与权威提示按信号归档在{' '}
                      <Link href="/cases" className="text-[var(--gold)] underline underline-offset-4">
                        案例库
                      </Link>
                      ，可用于核对你遇到的话术；怎么处理被骗，去{' '}
                      <Link href="/safecall" className="text-[var(--gold)] underline underline-offset-4">
                        求助页
                      </Link>
                      。
                    </p>
                  ),
                },
              ]}
            />
          </NightCard>
        </section>
      </div>
      </div>
    </div>
  );
}
