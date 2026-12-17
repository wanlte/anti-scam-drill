import Link from 'next/link';
import Image from 'next/image';
import { SCENARIOS } from '@/data/scenarios';
import { SIGNALS } from '@/data/signals';
import { dominantSignal } from '@/lib/scenarioSignals';
import { HomeRecommendation } from '@/components/home/HomeRecommendation';
import { SignalWall, type WallGroup } from '@/components/home/SignalWall';
import { Disclosure } from '@/components/ui/disclosure';
import { NightCard } from '@/components/ui/night-card';
import { SlideToDefense } from '@/components/home/SlideToDefense';
import { CaseCarousel } from '@/components/home/CaseCarousel';
import { TipsSearch } from '@/components/home/TipsSearch';
import type { SignalId } from '@/lib/types';
import './home-interactive.css';

// 批次 4：P1 首页（演练场）。6+1 路由收敛后，旧的营销长页全部收进这一页。
export default function HomePage() {
  const groups: WallGroup[] = SIGNALS.map(sig => ({
    signal: {
      id: sig.id,
      label: sig.label,
      layer: sig.layer,
      severity: sig.severity,
      plainMeaning: sig.plainMeaning,
      correctAction: sig.correctAction,
    },
    scenarios: SCENARIOS.filter(s => dominantSignal(s) === sig.id).map(s => ({
      id: s.id,
      title: s.title,
      goal: s.goal,
    })),
  }));

  const recBySignal: Record<string, string> = {};
  for (const s of SCENARIOS) {
    const key: SignalId = dominantSignal(s);
    if (!recBySignal[key]) recBySignal[key] = s.id;
  }

  return (
    <div className="pb-8 hd">
      <section className="relative overflow-hidden border-b border-[var(--night-line)]">
        <Image
          src="/hero-duel.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--night-0)_10%,rgba(11,10,12,0.82)_52%,rgba(11,10,12,0.25))]" />
        <div className="relative z-10 mx-auto max-w-5xl px-5 py-16 sm:py-24">
          <p className="type-eyebrow">反诈演练场 · 防守侧</p>
          <h1 className="type-display mt-4 max-w-[16ch] text-[var(--moon)]">
            那一秒，
            <br />
            手比脑子快。
          </h1>
          <p className="type-lead mt-5 max-w-[40ch]">
            你站在被骗者这一侧。骗子施压的那一刻，练的是做对那一个动作。
          </p>
          <SlideToDefense />
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-5">
        <HomeRecommendation recBySignal={recBySignal} />

        <section id="cases" className="scroll-mt-20 pt-16">
          <p className="type-eyebrow">案例库 · 信息库</p>
          <h2 className="type-h2 mt-2 text-[var(--moon)]">真实通报，认得清手法</h2>
          <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-[var(--moon-dim)]">
            精选来自公安通报与权威媒体的真实案例，每张卡是一个典型手法与一句官方提示。悬停暂停，点开可看原始出处。
          </p>
          <div className="mt-6">
            <CaseCarousel />
          </div>
        </section>

        <section id="tips" className="scroll-mt-20 pt-16">
          <p className="type-eyebrow">防诈技巧 · 十格信号</p>
          <h2 className="type-h2 mt-2 text-[var(--moon)]">把正确动作，提前存进手边</h2>
          <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-[var(--moon-dim)]">
            情绪层 7 条、资产层 3 条。输入关键词即时筛选，点开看命中这一格时该怎么做。
          </p>
          <TipsSearch />
        </section>

        <section id="wall" className="scroll-mt-20 pt-16">
          <p className="type-eyebrow">十信号墙</p>
          <h2 className="type-h2 mt-2 text-[var(--moon)]">先认话术，再练反应</h2>
          <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-[var(--moon-dim)]">
            情绪层 7 条、资产层 3 条。每个场景按它最常出现的话术归入一组；展开就能看到场景和两种剂型——自己当受骗者练「挨一轮打」，或者反过来当骗子练「我当骗子」。
          </p>
          <div className="mt-6">
            <SignalWall groups={groups} />
          </div>
        </section>

        <section id="about" className="scroll-mt-20 pt-16">
          <NightCard eyebrow="关于">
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
  );
}
