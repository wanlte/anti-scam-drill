import Link from 'next/link';
import { SCENARIOS } from '@/data/scenarios';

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
          <span className="block mt-2 text-sm text-neutral-500">训练中默认沉默（信号不提前剧透），你可以主动求助（求助不计独立识别率）。</span>
        </p>
        <Link
          href="/scenarios"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-medium text-primary-foreground transition hover:bg-primary-dark"
        >
          选择场景开始训练 →
        </Link>
      </section>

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

      {/* 场景预览 */}
      <section className="py-10">
        <h2 className="text-xl font-semibold mb-4">三种场景，覆盖最常见的诈骗类型</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {SCENARIOS.map(s => (
            <Link key={s.id} href={`/train?scenario=${s.id}`} className="block rounded-xl border border-border bg-card p-5 hover:border-primary transition">
              <div className="text-xs text-neutral-500 mb-1">场景 · {s.id}</div>
              <div className="font-semibold mb-2">{s.title}</div>
              <div className="text-sm text-neutral-600 line-clamp-2">{s.persona.slice(0, 40)}...</div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
