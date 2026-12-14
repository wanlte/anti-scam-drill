import Link from 'next/link';
import {
  Clock,
  ShieldCheck,
  ArrowRightLeft,
  Smartphone,
  ExternalLink,
  FileSearch,
  EyeOff,
  HeartHandshake,
  Gift,
  Undo2,
  ArrowRight,
  MessagesSquare,
  BookOpen,
  Quote,
} from 'lucide-react';
import { SCENARIOS } from '@/data/scenarios';
import { EVIDENCE_CASES, CASE_FAMILIES } from '@/data/cases';
import { QuizEntry } from '@/components/QuizEntry';
import { RankBadge } from '@/components/RankBadge';
import { HeroChat } from '@/components/HeroChat';
import type { LucideIcon } from 'lucide-react';

const SIGNAL_ICONS: Record<string, LucideIcon> = {
  urgency: Clock,
  authority: ShieldCheck,
  fund_transfer: ArrowRightLeft,
  otp_or_remote: Smartphone,
  channel_switch: ExternalLink,
  info_harvest: FileSearch,
  secrecy: EyeOff,
  emotional: HeartHandshake,
  reward_promise: Gift,
  refund_bait: Undo2,
};

const SIGNALS: { label: string; id: string }[] = [
  { label: '制造紧迫感', id: 'urgency' },
  { label: '冒用权威', id: 'authority' },
  { label: '引导转账', id: 'fund_transfer' },
  { label: '索要验证码', id: 'otp_or_remote' },
  { label: '跳出官方', id: 'channel_switch' },
  { label: '套取信息', id: 'info_harvest' },
  { label: '要求保密', id: 'secrecy' },
  { label: '情感绑架', id: 'emotional' },
  { label: '承诺高回报', id: 'reward_promise' },
  { label: '退款理赔', id: 'refund_bait' },
];

const MODULES: {
  href: string;
  icon: LucideIcon;
  index: string;
  eyebrow: string;
  title: string;
  desc: string;
  meta: string;
  primary?: boolean;
}[] = [
  {
    href: '/train',
    icon: MessagesSquare,
    index: '壹',
    eyebrow: '核心训练',
    title: '模拟训练',
    desc: 'AI 扮演诈骗分子，从高发场景里盲抽一个给你，多轮诱导对话。全程不告诉你这是哪种骗局——测的不是你记住了什么，而是你当场怎么反应。',
    meta: `${SCENARIOS.length} 个场景 / 盲抽 / 可解释报告`,
    primary: true,
  },
  {
    href: '/reverse',
    icon: ArrowRightLeft,
    index: '贰',
    eyebrow: '视角反转',
    title: '反转挑战',
    desc: '换你当骗子。AI 扮演一个有防守意识的普通人，12 轮之内你能让他转账吗？站到对面，才会看清每一步话术是怎么设计的。',
    meta: '攻防换位 / 12 轮 / 胜负判定',
  },
  {
    href: '/cases',
    icon: BookOpen,
    index: '叁',
    eyebrow: '真实还原',
    title: '真实案卷',
    desc: `${EVIDENCE_CASES.length} 条来自公安部、最高检、地方公安与高校通报的案件，覆盖 ${CASE_FAMILIES.length} 个行为族。原文摘录、来源链接、五阶段话术链逐条拆开。`,
    meta: '非虚构 / 原文摘录 / 可溯源',
  },
];

const STATS = [
  { value: '25.8', unit: '万起', label: '2025 年全国侦破电诈案件', source: '公安部 · 2026.06' },
  {
    value: '45.86',
    unit: '%',
    label: '16–35 岁青年占受骗人比例，为各年龄段最高',
    source: '湖北省公安厅 · 2026.03',
  },
  { value: '85', unit: '%', label: '十大高发类型占全部电诈案件比例', source: '公安部刑侦局 · 2026.06' },
];

export default function Home() {
  return (
    <div className="relative">
      {/* ================= 首屏 ================= */}
      <section className="relative overflow-hidden border-b border-border">
        {/* 背景：稿纸横格。压到 4.5% 透明度，只作纹理不作图案。
            不用渐变光球——那是 SaaS 首屏的默认解法，和"案卷"无关。 */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(26,22,17,0.042) 0px, rgba(26,22,17,0.042) 1px, transparent 1px, transparent 34px)',
          }}
        />
        {/* 顶部向下的纸色遮罩，让横格从上方自然淡出 */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              'linear-gradient(to bottom, var(--background) 0%, transparent 22%, transparent 62%, var(--background) 100%)',
          }}
        />

        {/* 首屏两栏。移动端单栏（文字优先，手机在下方）；
            桌面端 lg 起分栏，右侧手机让页面在 1440px 下不空。
            items-center 让手机垂直居中于文字块，而不是顶对齐——
            顶对齐会让右侧看起来"挂"在标题上。 */}
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 pb-12 pt-12 lg:grid-cols-[1.35fr_0.65fr] lg:gap-16 lg:pb-16 lg:pt-14">
          <div>
            {/* 眉标行：卷宗编号的气质 */}
            <div className="reveal flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-tag border border-accent/40 px-2 py-0.5 text-[11px] font-semibold tracking-[0.14em] text-accent">
                案卷 · 反诈演练
              </span>
              <span className="text-[11px] tracking-[0.14em] text-muted-foreground">
                AI 角色扮演 · 无需注册 · 数据不出浏览器
              </span>
            </div>

            {/* 主标题。"被诈骗的人"加朱砂下划线——它是整句话的钩子。
                宋体在大字号下笔画有粗细对比，比黑体压得住。
                下划线用 border-b 而非绝对定位 span：inline-block 内
                inset-x-0 会脱离行盒宽度，线会消失。 */}
            <h1 className="reveal type-display -ml-1 mt-6 max-w-[20ch]">
              当一次
              <span className="mx-0.5 border-b-[3px] border-accent pb-0.5">被诈骗的人</span>
              ，
              <br />
              比看一百条新闻管用。
            </h1>

            <p className="reveal type-lead mt-7 max-w-lg">
              AI 扮演真实的诈骗分子，一轮一轮地诱导你。结束之后摊开报告：你踩中了哪些陷阱、哪句话暴露了什么信号、下次应该怎么接。
            </p>

            {/* CTA。主按钮黑底白字——这套纸色里最硬的对比。
                次动作只做文字链接，不给第二个按钮，因为这里只有一个动作是对的。 */}
            <div className="reveal mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
              <Link
                href="/train"
                className="group inline-flex h-12 w-fit items-center justify-center gap-2.5 rounded-control bg-primary px-7 text-[15px] font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark active:translate-y-px"
              >
                开始随机演练
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/cases"
                className="group inline-flex w-fit items-center gap-1.5 text-sm text-foreground/70 transition hover:text-accent"
              >
                先读真实案卷
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>

            {/* 关键设定：场景不可选。产品最反直觉、也最核心的设计，
                单独用一条左侧朱砂线讲清楚，不塞进正文当附注。 */}
            <div className="reveal mt-9 max-w-lg border-l-2 border-accent/50 pl-4">
              <p className="text-sm leading-relaxed text-muted-foreground">
                场景随机，你事先不会知道是哪一个。
                <span className="text-foreground/85">
                  这不是刁难——真实的诈骗从不会提前报出类型。
                </span>
              </p>
            </div>

            <div className="reveal mt-7">
              <RankBadge />
            </div>
          </div>

          {/* 右侧手机。移动端也显示，但降到更小尺寸并居中——
              它是理解产品最快的入口，不该在手机上被藏起来。 */}
          <div className="reveal flex justify-center lg:justify-end">
            <HeroChat />
          </div>
        </div>
      </section>

      {/* ================= 三个模块 ================= */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:py-20">
        <div className="mb-9 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="type-eyebrow">三种练法</div>
            <h2 className="type-title mt-2">识别、看透、再迁移</h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            被动挨一次，主动骗一次，最后读一遍真实发生过的。三个层次，缺一层都容易忘。
          </p>
        </div>

        {/* 一处边框 + 内部 1px 分隔线，替代三张各自带阴影的卡片。
            三个模块权重相同，卡片化会造成三次视觉噪音。 */}
        <div className="grid gap-px overflow-hidden rounded-card border border-border bg-border md:grid-cols-3">
          {MODULES.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.href}
                href={m.href}
                className={`group relative flex flex-col bg-card p-6 transition-colors md:p-7 ${
                  m.primary ? 'hover:bg-primary-soft/50' : 'hover:bg-muted/70'
                }`}
              >
                {/* 序号用中文数字 + 宋体，像卷宗的分册编号 */}
                <div className="flex items-start justify-between">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-control border ${
                      m.primary
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border text-foreground/70'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </div>
                  {/* 序号用中文数字 + 宋体，像卷宗的分册编号。
                      之前用 neutral-300 和半透明，实际渲染几乎看不见——
                      这里给足对比度：neutral-500 实色，hover 转朱砂。 */}
                  <span className="font-serif text-[1.6rem] leading-none text-neutral-500 transition-colors group-hover:text-accent">
                    {m.index}
                  </span>
                </div>

                <div className="type-eyebrow mt-6">{m.eyebrow}</div>
                <h3 className="mt-1.5 text-lg">{m.title}</h3>
                <p className="mt-3 flex-1 text-[13.5px] leading-[1.8] text-muted-foreground">
                  {m.desc}
                </p>

                {/* 元信息用等宽字体，像贴在卷宗上的档案标签 */}
                <div className="mt-6 border-t border-border pt-3 font-mono text-[11px] tracking-wide text-neutral-500">
                  {m.meta}
                </div>

                <div className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground transition-colors group-hover:text-accent">
                  进去
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ================= 测验入口 ================= */}
      <div className="mx-auto max-w-6xl px-4">
        <QuizEntry />
      </div>

      {/* ================= 十种信号 ================= */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:py-20">
        <div className="mb-9 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="type-eyebrow">识别清单</div>
            <h2 className="type-title mt-2">十种信号，每一种都会在演练里出现</h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            报告会指出它出现在第几轮、原话是什么、当时该怎么接。
          </p>
        </div>

        {/* 分隔线网格。10 个同等权重的条目，卡片化会造成十次噪音，
            网格线只画一次。
            边框做法：容器带 border，格子只画 border-r + border-b，
            再用 -mr/-mb 把最右列和最底行的多余线吃掉——否则会在
            容器内侧叠加出粗线。 */}
        <div className="overflow-hidden rounded-card border border-border bg-card">
          <div className="-mb-px -mr-px grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
            {SIGNALS.map(({ label, id }, i) => {
              const Icon = SIGNAL_ICONS[id] ?? ShieldCheck;
              return (
                <div
                  key={id}
                  className="group relative border-b border-r border-border p-4 transition-colors hover:bg-muted/70"
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0 text-neutral-500 transition-colors group-hover:text-accent" />
                    <span className="text-[13px] font-medium leading-snug text-foreground">
                      {label}
                    </span>
                  </div>
                  <span className="mt-1.5 block font-mono text-[10px] tracking-wider text-neutral-300">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= 数据与依据 ================= */}
      <section className="border-t border-border bg-muted/50">
        <div className="mx-auto max-w-6xl px-4 py-16 md:py-20">
          <div className="grid gap-10 md:grid-cols-[1fr_1.3fr] md:gap-14">
            {/* 左侧：为什么值得练 */}
            <div>
              <div className="type-eyebrow">为什么值得练</div>
              <h2 className="type-title mt-2">
                不是编的剧本。
                <br />
                每一类都能追到通报。
              </h2>
              <p className="mt-5 text-sm leading-[1.85] text-muted-foreground">
                题库覆盖十大高发类型，以及校园、求职、AI 拟声等衍生场景共{' '}
                <strong className="font-semibold text-foreground">{SCENARIOS.length} 类</strong>
                。每个场景的诱导结构、真实案例与官方防范提示都标注来源，在演练报告里逐条展开。
              </p>
              <Link
                href="/about"
                className="group mt-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-accent"
              >
                看完整的依据说明
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>

            {/* 右侧：三条统计。数字用宋体大字号，单位缩小上标——
                避免"25.8 万起"被读成一整串。分隔线而非卡片。 */}
            <div className="divide-y divide-border border-t border-border">
              {STATS.map((s) => (
                <div key={s.label} className="flex items-baseline gap-5 py-5">
                  <div className="flex shrink-0 items-baseline">
                    <span className="tabular font-serif text-[2.2rem] leading-none tracking-tight text-foreground">
                      {s.value}
                    </span>
                    <span className="ml-1 text-sm font-medium text-accent">{s.unit}</span>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] leading-snug text-foreground/85">{s.label}</div>
                    <div className="mt-1 font-mono text-[10.5px] tracking-wide text-neutral-500">
                      {s.source}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================= 结尾 ================= */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:py-24">
        <div className="relative overflow-hidden rounded-card border border-border bg-card px-6 py-12 md:px-14 md:py-16">
          {/* 右上角一枚淡印章。整页唯一一处"盖章"的视觉隐喻，
              透明度压到 12%——是纸上的旧印，不是贴纸。 */}
          <div
            aria-hidden
            className="pointer-events-none absolute -right-6 -top-6 flex h-32 w-32 rotate-12 items-center justify-center rounded-full border-2 border-accent/25 font-serif text-[13px] tracking-[0.3em] text-accent/25"
          >
            可预防
          </div>

          <Quote className="h-7 w-7 text-accent/40" />
          <p className="mt-5 max-w-2xl font-serif text-[1.4rem] leading-[1.6] tracking-tight md:text-[1.7rem]">
            被骗的人不是因为笨。
            <br />
            是因为那一刻，没有人提醒他该停下来。
          </p>
          <p className="mt-5 max-w-lg text-sm leading-[1.85] text-muted-foreground">
            演练能做的，就是把那个「停下来」的瞬间，提前练成肌肉记忆。
          </p>

          <div className="mt-9 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Link
              href="/train"
              className="group inline-flex h-12 items-center justify-center gap-2.5 rounded-control bg-primary px-7 text-[15px] font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark active:translate-y-px"
            >
              开始随机演练
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <span className="text-xs text-muted-foreground">
              免费 · 无需注册 · 全程约 5 分钟
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
