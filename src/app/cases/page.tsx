import Link from 'next/link';
import { ArrowRight, ShieldAlert, Database } from 'lucide-react';
import CasesClient from './CasesClient';
import { EVIDENCE_CASES, CASE_FAMILIES } from '@/data/cases';

export const instant = false;

export default function CasesPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-10 md:pt-14">
      {/* 卷宗首页抬头：栏目名 → 标题 → 导语 → 口径说明。
          这一页的承诺是"非虚构、可溯源"，所以口径说明必须在索引之前，
          不能放在最底下的免责声明里。 */}
      <header className="border-b border-border pb-8">
        <div className="type-eyebrow">真实案卷库</div>
        <h1 className="type-title mt-2.5 max-w-[24ch]">先看懂真实话术链，再去演练里遇到它</h1>
        <p className="type-lead mt-4 max-w-[62ch]">
          这里没有虚构的受害者、金额或对话。每条案件都保留公开来源、发布时间与原文摘录；
          「五阶段话术链、心理机制、退出点」是我们基于通报做的防御结构分析，不会冒充案件原话。
        </p>

        {/* 口径：三项数字 + 一条诚实标注，用分隔线表格而不是三张卡 */}
        <dl className="mt-7 grid max-w-2xl grid-cols-2 gap-px overflow-hidden border border-border bg-border sm:grid-cols-4">
          {[
            [String(EVIDENCE_CASES.length), '条不同案件'],
            [String(CASE_FAMILIES.length), '个行为族'],
            ['公开', '来源全部可点开核对'],
            ['不补全', '缺失即标注「通报未披露」'],
          ].map(([value, label]) => (
            <div key={label} className="bg-card px-4 py-3">
              <dt className="tabular font-serif text-[1.05rem] leading-none text-foreground">{value}</dt>
              <dd className="mt-1.5 font-mono text-[10.5px] leading-snug tracking-wide text-neutral-500">
                {label}
              </dd>
            </div>
          ))}
        </dl>

        <p className="mt-4 flex items-start gap-1.5 text-[12.5px] leading-[1.8] text-muted-foreground">
          <Database className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-500" />
          <span>
            通报未披露的信息统一标注
            <span className="font-medium text-warning">「通报未披露」</span>
            ，不做推测补全——看到这个标记，说明来源本身没有写。
          </span>
        </p>
      </header>

      <div className="mt-8">
        <CasesClient />
      </div>

      {/* 重要提醒：警示用赭石，不用亮黄横幅 */}
      <section className="mt-10 border-l-2 border-warning bg-warning-soft px-5 py-4">
        <div className="flex items-center gap-1.5 font-mono text-[10.5px] tracking-[0.14em] text-warning">
          <ShieldAlert className="h-3.5 w-3.5" />
          重要提醒
        </div>
        <p className="mt-2 max-w-[68ch] text-[13.5px] leading-[1.85] text-foreground/85">
          案卷只用于识骗与防守训练，请勿模仿或传播其中的诱导结构。如果你或家人遇到类似情况，
          立即停止转账、保留聊天与转账记录，并拨打 <strong className="tabular font-semibold text-foreground">96110</strong>；
          已经被骗请尽快拨打 <strong className="tabular font-semibold text-foreground">110</strong> 报警。
        </p>
      </section>

      <footer className="mt-8 border-t border-border pt-4">
        <p className="max-w-[68ch] text-[12px] leading-[1.8] text-muted-foreground">
          来源包括公安部、最高人民检察院、地方公安机关、高校保卫处及权威媒体公开报道。
          金额、年龄与案件结局以来源发布时点为准；「及时拦截／止损」不等于已经造成损失。
        </p>
        <Link
          href="/train"
          className="group mt-4 inline-flex h-11 items-center gap-1.5 text-[13px] font-medium text-foreground transition-colors hover:text-accent"
        >
          用随机盲抽检验自己能否识别
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </footer>
    </main>
  );
}
