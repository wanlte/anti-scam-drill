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
  ShieldAlert,
  MessagesSquare,
  ArrowLeftRight,
  BookOpen,
  CheckCircle2,
} from 'lucide-react';
import { SCENARIOS } from '@/data/scenarios';
import { EVIDENCE_CASES, CASE_FAMILIES } from '@/data/cases';
import { QuizEntry } from '@/components/QuizEntry';
import { RankBadge } from '@/components/RankBadge';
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
  eyebrow: string;
  title: string;
  desc: string;
  hooks: string[];
  primary?: boolean;
}[] = [
  {
    href: '/train',
    icon: MessagesSquare,
    eyebrow: '核心训练',
    title: '模拟训练',
    desc: 'AI 扮演真实诈骗分子，从高发场景中随机盲抽一个，多轮诱导对话。全程不告诉你是哪种骗局——测的不是知识记忆，而是你的真实反应。',
    hooks: ['随机盲抽', '多轮对话', '可解释报告'],
    primary: true,
  },
  {
    href: '/reverse',
    icon: ArrowLeftRight,
    eyebrow: '视角反转',
    title: '反转挑战',
    desc: '换个立场：你来当诈骗分子，AI 扮演有防守意识的普通人。12 轮之内你能让对方上当吗？用攻防换位，真正理解骗子的每一步套路。',
    hooks: ['攻防换位', '胜负判定', '危险分追踪'],
  },
  {
    href: '/cases',
    icon: BookOpen,
    eyebrow: '真实还原',
    title: '真实案例',
    desc: `${EVIDENCE_CASES.length} 条来自公安部、最高检、地方公安及高校通报的不同案件，覆盖 ${CASE_FAMILIES.length} 个行为族。每条保留原文摘录与来源链接，并拆解心理机制、五阶段话术链和每个阶段的退出点。`,
    hooks: ['非虚构改编', '五段结构', '话术对照'],
  },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 md:py-20">
      {/* Hero */}
      <section className="relative text-center py-10 md:py-14">
        {/* 极淡品牌色辉光：唯一一处装饰性背景，克制不喧宾夺主 */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-[radial-gradient(60%_60%_at_50%_0%,rgba(36,86,214,0.10),transparent_70%)]"
        />
        <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-medium text-primary mb-5">
          <ShieldAlert className="h-3.5 w-3.5" />
          AI 角色扮演 · 零门槛反诈训练
        </div>
        <h1 className="text-4xl md:text-5xl font-semibold tracking-tight leading-[1.15] mb-5">
          当一次“被诈骗的人”，<br className="hidden md:inline" />
          比看一百条新闻管用。
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8 leading-relaxed">
          AI 扮演真实诈骗分子，多轮诱导对话。结束后摊开报告——你中了哪些陷阱、哪句话暴露了什么信号、下次该怎么说。
          <span className="block mt-2 text-sm text-neutral-500">场景随机盲抽，你不知道会遇到哪种骗局——这才是真实的处境。</span>
        </p>
        <div className="flex flex-col items-center gap-4">
          <Link
            href="/train"
            className="inline-flex items-center gap-2 rounded-control bg-primary px-6 py-3 font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark hover:-translate-y-0.5"
          >
            开始随机演练
            <ArrowRight className="h-4 w-4" />
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/personas" className="text-sm text-muted-foreground hover:text-primary transition underline-offset-2 hover:underline">
              自定义诈骗者画像 →
            </Link>
          </div>
        </div>
        <div className="mt-8 flex justify-center">
          <RankBadge />
        </div>
      </section>

      {/* 三大训练模块：显化模拟训练 / 反转挑战 / 真实案例 */}
      <section className="py-10">
        <div className="mb-6 text-center">
          <h2 className="text-2xl font-semibold tracking-tight">三种方式，练出你的反诈本能</h2>
          <p className="text-sm text-muted-foreground mt-1">
            从被动体验到主动攻防，再到真实案例复盘——覆盖识别、理解、迁移三个层次。
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          {MODULES.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.href}
                href={m.href}
                className={`group flex flex-col rounded-card border bg-card p-6 transition hover:-translate-y-0.5 hover:shadow-float ${
                  m.primary ? 'border-primary/30' : 'border-border hover:border-primary/30'
                }`}
              >
                <div
                  className={`mb-4 flex h-11 w-11 items-center justify-center rounded-control ${
                    m.primary
                      ? 'bg-primary text-primary-foreground shadow-primary'
                      : 'bg-primary-soft text-primary'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="text-xs font-medium text-primary mb-1">{m.eyebrow}</div>
                <h3 className="text-lg font-semibold tracking-tight mb-2">{m.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed flex-1">{m.desc}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {m.hooks.map((h) => (
                    <span
                      key={h}
                      className="inline-flex items-center gap-1 rounded-tag bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                    >
                      <CheckCircle2 className="h-3 w-3 text-safe" />
                      {h}
                    </span>
                  ))}
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary transition-all group-hover:gap-2">
                  进入
                  <ArrowRight className="h-4 w-4" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <QuizEntry />

      {/* 信号速览 */}
      <section className="py-10">
        <div className="mb-5">
          <h2 className="text-2xl font-semibold tracking-tight">你会学到识别的 10 种诈骗信号</h2>
          <p className="text-sm text-muted-foreground mt-1">每一种都在演练中出现，并在报告里给出原话证据与正确应对。</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {SIGNALS.map(({ label, id }) => {
            const Icon = SIGNAL_ICONS[id] ?? ShieldCheck;
            return (
              <div
                key={id}
                className="group rounded-card border border-border bg-card p-4 text-center transition hover:border-primary/30 hover:shadow-float hover:-translate-y-0.5"
              >
                <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-control bg-primary-soft text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="text-sm font-medium text-foreground">{label}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 权威依据 */}
      <section className="py-10">
        <div className="mb-5">
          <h2 className="text-2xl font-semibold tracking-tight">为什么这些场景值得练</h2>
          <p className="text-sm text-muted-foreground mt-1">不是凭空编的剧本——每一类都对应真实高发案件。</p>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            { value: '25.8 万起', label: '2025 年全国侦破电诈案件', source: '公安部 · 2026.06' },
            { value: '45.86%', label: '16-35 岁青年占受骗人比例（最高）', source: '湖北省公安厅 · 2026.03' },
            { value: '85%', label: '十大高发类型占全部电诈案件比例', source: '公安部刑侦局 · 2026.06' },
          ].map((s) => (
            <div key={s.value} className="rounded-card border border-border bg-card p-5 transition hover:shadow-soft">
              <div className="text-3xl font-semibold tabular-nums text-primary tracking-tight mb-1">{s.value}</div>
              <div className="text-sm text-foreground/80 mb-2 leading-snug">{s.label}</div>
              <div className="text-xs text-neutral-500">{s.source}</div>
            </div>
          ))}
        </div>
        <p className="mt-5 text-sm text-muted-foreground leading-relaxed">
          题库覆盖十大高发类型及校园、求职、AI 拟声等衍生场景共 {SCENARIOS.length} 类，每个场景的诱导结构与真实案例均可溯源到公安部、地方公安及高校保卫处的公开通报，
          在演练报告里逐条展开。
        </p>
      </section>
    </div>
  );
}
