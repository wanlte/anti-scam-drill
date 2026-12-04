import Link from 'next/link';
import { SCENARIOS } from '@/data/scenarios';
import { QuizEntry } from '@/components/QuizEntry';

export default function Home() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      {/* Hero */}
      <section className="text-center py-12">
        <div className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary mb-4">
          AI 角色扮演 · 零门槛反诈训练
        </div>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-tight mb-4">
          当一次"被诈骗的人"，<br className="hidden md:inline" />
          比看一百条新闻管用。
        </h1>
        <p className="text-lg text-neutral-600 max-w-2xl mx-auto mb-8">
          AI 扮演真实诈骗分子，多轮诱导对话。结束后摊开报告——你中了哪些陷阱、哪句话暴露了什么信号、下次该怎么说。
          <span className="block mt-2 text-sm text-neutral-500">场景随机盲抽，你不知道会遇到哪种骗局——这才是真实的处境。</span>
        </p>
        <Link
          href="/train"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-medium text-primary-foreground transition hover:bg-primary-dark"
        >
          开始随机演练 →
        </Link>
      </section>

      <QuizEntry />

      {/* 信号速览 */}
      <section className="py-10">
        <h2 className="text-xl font-semibold mb-4">你会学到识别的 10 种诈骗信号</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 text-sm">
          {[
            ['制造紧迫感', 'urgency'],
            ['冒用权威', 'authority'],
            ['引导转账', 'fund_transfer'],
            ['索要验证码', 'otp_or_remote'],
            ['跳出官方', 'channel_switch'],
            ['套取信息', 'info_harvest'],
            ['要求保密', 'secrecy'],
            ['情感绑架', 'emotional'],
            ['承诺高回报', 'reward_promise'],
            ['退款理赔', 'refund_bait'],
          ].map(([label, id]) => (
            <div key={id} className="rounded-lg border border-border bg-card p-3 text-center">
              {label}
            </div>
          ))}
        </div>
      </section>

      {/* 权威依据 */}
      <section className="py-10">
        <h2 className="text-xl font-semibold mb-4">为什么这些场景值得练</h2>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="text-2xl font-bold text-primary mb-1">25.8 万起</div>
            <div className="text-sm text-neutral-600 mb-2">2025 年全国侦破电诈案件</div>
            <div className="text-xs text-neutral-500">公安部 · 2026.06</div>
          </div>
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="text-2xl font-bold text-primary mb-1">45.86%</div>
            <div className="text-sm text-neutral-600 mb-2">16-35 岁青年占受骗人比例（最高）</div>
            <div className="text-xs text-neutral-500">湖北省公安厅 · 2026.03</div>
          </div>
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="text-2xl font-bold text-primary mb-1">85%</div>
            <div className="text-sm text-neutral-600 mb-2">十大高发类型占全部电诈案件比例</div>
            <div className="text-xs text-neutral-500">公安部刑侦局 · 2026.06</div>
          </div>
        </div>
        <p className="mt-4 text-sm text-neutral-600">
          题库覆盖十大高发类型中的 {SCENARIOS.length} 类，每个场景的诱导结构与真实案例均可溯源到公安部、地方公安及高校保卫处的公开通报，
          在演练报告里逐条展开。
        </p>
      </section>
    </div>
  );
}
