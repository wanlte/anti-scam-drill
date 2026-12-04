import Link from 'next/link';
import CasesClient from './CasesClient';

export const instant = false;

export default function CasesPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 space-y-6">
      <section className="space-y-1">
        <div className="text-xs text-neutral-500">真实案例 · 非虚构改编</div>
        <h1 className="text-2xl font-bold">真实诈骗案例：看看别人是怎么被一步步拉下水的</h1>
        <p className="text-sm text-neutral-600 leading-relaxed pt-2">
          以下案例改编自公安部、最高检及公开媒体报道的真实案件结构。人名、金额、时间均为虚构化处理，
          不指向具体个人或真实事件。案例的教育意义在于展示诈骗话术的组合拳——每一轮看似合理，但合在一起就是一个精心设计的心理操控链。
        </p>
      </section>

      <CasesClient />

      <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 leading-relaxed">
        <strong>重要提醒：</strong>案例中的诈骗话术是真实发生过的，请不要在其他场景下模仿或传播。
        如果你的经历与案例相似，说明你遇到的可能也是同一类型诈骗，立即挂断并拨打 <strong>96110</strong>。
      </section>

      <section className="text-xs text-neutral-400 pt-4">
        数据来源：公安部 2025-2026 年反诈通报、最高人民检察院工作报告、权威媒体公开报道。案例已做抽象化处理，
        保留"诈骗者话术 → 受害者行为 → 命中的风险信号 → 结局 → 防范建议"五段结构，帮助你建立从"别人的故事"到"自己能识别"的认知迁移。
        <Link href="/train" className="text-primary hover:underline ml-1">想亲自体验一遍？去做随机演练 →</Link>
      </section>
    </main>
  );
}
