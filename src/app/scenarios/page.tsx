import Link from 'next/link';
import { SCENARIOS } from '@/data/scenarios';

export default function ScenariosPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <div className="text-center">
        <div className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary mb-4">
          随机盲抽 · 场景未知
        </div>
        <h1 className="text-3xl font-bold mb-4">你不知道接下来会遇到谁</h1>
        <p className="text-neutral-600 leading-relaxed mb-8">
          真实的诈骗从来不会提前告诉你"我是哪种类型"。所以我们不让你选场景——
          系统会从 <strong className="text-neutral-900">{SCENARIOS.length} 个高发场景</strong>中随机抽一个给你，
          演练全程不显示场景名称，直到报告揭晓。
        </p>

        <Link
          href="/train"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-8 py-4 text-lg font-medium text-primary-foreground transition hover:bg-primary-dark"
        >
          开始随机演练 →
        </Link>

        <p className="mt-4 text-xs text-neutral-500">
          想再练一次？每次点击都会重新随机分配。
        </p>
      </div>

      <div className="mt-12 space-y-4">
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold mb-2">为什么不让选场景</h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            一旦你提前知道"这是刷单诈骗"，你的大脑就会自动进入检查模式，
            这次训练测的就不是你的真实反应，而是你的知识记忆。
            随机盲抽保留了<strong className="text-neutral-900">不确定性</strong>——
            这恰恰是诈骗分子最依赖、也最该被训练的部分。
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold mb-2">场景库依据</h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            题库覆盖公安部 2026 年 6 月通报的<strong className="text-neutral-900">十大高发诈骗类型</strong>中的 5 类
            （该 10 类合计占全部电诈案件的 85%）。每个场景的诱导结构、真实案例与官方防范提示都标注了来源，
            在演练结束后的报告中逐条展开。
          </p>
        </div>

        <div className="rounded-lg bg-neutral-100 p-4 text-sm text-neutral-600">
          <strong className="text-neutral-800">提示：</strong>
          训练中默认<span className="font-semibold text-warning">不显示信号徽章</span>
          （让你真实感受"不知道哪句话有问题"的状态）。你可以随时点击 💡 求助，求助轮不计独立识别率。
          演练结束后报告会一次性摊开所有信号与场景真实数据。
        </div>
      </div>
    </div>
  );
}
