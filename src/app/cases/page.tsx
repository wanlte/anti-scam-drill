import Link from 'next/link';
import { ArrowRight, ShieldAlert, Database } from 'lucide-react';
import CasesClient from './CasesClient';
import { EVIDENCE_CASES, CASE_FAMILIES } from '@/data/cases';

export const instant = false;

export default function CasesPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 md:py-14 space-y-6">
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Database className="h-3.5 w-3.5 text-primary" />
          真实案卷库 · {EVIDENCE_CASES.length} 条不同案件 · {CASE_FAMILIES.length} 个行为族
        </div>
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
          先看懂真实话术链，再去演练里遇到它
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          这里没有虚构的受害者、金额或对话。每条案件都保留公开来源、发布时间与原文摘录；
          “五阶段话术链、心理机制、退出点”是我们基于通报做的防御结构分析，不会冒充案件原话。
          通报未披露的信息统一标注“通报未披露”，不做推测补全。
        </p>
      </section>

      <CasesClient />

      <section className="rounded-card border border-warning/30 bg-warning-soft/60 p-4 text-sm text-foreground/85 leading-relaxed">
        <strong className="inline-flex items-center gap-1.5 text-warning">
          <ShieldAlert className="h-4 w-4" />
          重要提醒：
        </strong>
        案卷只用于识骗与防守训练，请勿模仿或传播其中的诱导结构。如果你或家人遇到类似情况，
        立即停止转账、保留聊天与转账记录，并拨打 <strong className="text-foreground">96110</strong>；
        已经被骗请尽快拨打 110 报警。
      </section>

      <section className="text-xs text-muted-foreground pt-2 leading-relaxed">
        来源包括公安部、最高人民检察院、地方公安机关、高校保卫处及权威媒体公开报道。
        金额、年龄与案件结局以来源发布时点为准；“及时拦截/止损”不等于已经造成损失。
        <Link href="/train" className="inline-flex items-center gap-1 text-primary hover:underline ml-1 font-medium">
          用随机盲抽检验自己能否识别
          <ArrowRight className="h-3 w-3" />
        </Link>
      </section>
    </main>
  );
}
