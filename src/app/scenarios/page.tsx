import Link from 'next/link';
import { SCENARIOS } from '@/data/scenarios';

export default function ScenariosPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold mb-2">选择一个场景开始训练</h1>
      <p className="text-neutral-600 mb-8">三个场景覆盖最常见的诈骗套路。建议按顺序练一遍。</p>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {SCENARIOS.map((s, idx) => (
          <Link
            key={s.id}
            href={`/train?scenario=${s.id}`}
            className="group block rounded-xl border border-border bg-card p-5 hover:border-primary hover:shadow-md transition"
          >
            <div className="text-xs text-neutral-500 mb-1">场景 {idx + 1}</div>
            <div className="text-lg font-semibold mb-2 group-hover:text-primary transition">{s.title}</div>
            <div className="text-sm text-neutral-600 mb-3 leading-relaxed">
              {s.goal}
            </div>
            <div className="text-xs text-neutral-500 border-t border-border pt-3">
              共 {s.nodes.length} 步诱导
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-10 p-4 rounded-lg bg-neutral-100 text-sm text-neutral-600">
        <strong className="text-neutral-800">提示：</strong>
        训练中默认<span className="font-semibold text-warning">不显示信号徽章</span>
        （让你真实感受"不知道哪句话有问题"的状态）。你可以随时点击 💡 求助，求助轮不计独立识别率。
        演练结束后报告会一次性摊开所有信号。
      </div>
    </div>
  );
}
