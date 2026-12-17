import type { Scenario } from '@/lib/types';

// 演练结束后揭晓"这个场景到底对应哪类真实诈骗"，并摊开权威数据支撑。
// 只在报告页出现——演练过程中完全隐藏，这是盲抽设计的一部分。
//
// 视觉：白纸卡片 + 眉标小标题；关键数据用分隔线网格而不是四个小色块。

export function EvidencePanel({ scenario }: { scenario: Scenario }) {
  const { evidence } = scenario;

  return (
    <section className="night-card p-5 md:p-6">
      {/* 场景揭晓 */}
      <div className="border-b border-border pb-4">
        <div className="type-eyebrow">场景揭晓 · 真实数据支撑</div>
        <h2 className="mt-2 text-lg">{scenario.title}</h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{evidence.fraudType}</p>
        <p className="mt-1 font-mono text-xs tracking-wide text-[var(--moon-faint)]">{evidence.rank}</p>
      </div>

      {/* 关键数据：2 列分隔线网格，格子只画 border-r / border-b */}
      <div className="border-b border-border py-4">
        <div className="mb-2.5 flex items-baseline gap-2">
          <span className="type-eyebrow">关键数据</span>
          <span className="h-px flex-1 bg-border" aria-hidden />
        </div>
        <div className="overflow-hidden rounded-night border border-border">
          <div className="-mb-px -mr-px grid sm:grid-cols-2">
            {evidence.stats.map((s, i) => (
              <div key={i} className="border-b border-r border-border p-3">
                <div className="text-xs leading-snug text-muted-foreground">{s.label}</div>
                <div className="tabular mt-1 text-[13px] font-medium leading-snug text-foreground">
                  {s.value}
                </div>
                <div className="mt-2 font-mono text-xs tracking-wide text-[var(--moon-faint)]">
                  {s.source} · {s.date}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 真实案例：左侧折痕竖线，像摘录的引文块 */}
      <div className="border-b border-border py-4">
        <div className="mb-2.5 flex items-baseline gap-2">
          <span className="type-eyebrow">公开通报的真实案例</span>
          <span className="h-px flex-1 bg-border" aria-hidden />
        </div>
        <ul className="space-y-2.5">
          {evidence.realCases.map((c, i) => (
            <li
              key={i}
              className="border-l border-border pl-3 text-[13px] leading-[1.8] text-foreground/85"
            >
              {c}
            </li>
          ))}
        </ul>
      </div>

      {/* 官方提示：带序号，像清单 */}
      <div className="py-4">
        <div className="mb-2.5 flex items-baseline gap-2">
          <span className="type-eyebrow">官方防范提示</span>
          <span className="h-px flex-1 bg-border" aria-hidden />
        </div>
        <ol className="space-y-2">
          {evidence.authorityTips.map((t, i) => (
            <li key={i} className="flex gap-2.5 text-[13px] leading-[1.8] text-foreground/85">
              <span className="tabular shrink-0 font-mono text-xs leading-6 text-[var(--moon-faint)]">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span>{t}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* 免责说明：凹陷区 */}
      <div className="night-sunk px-3.5 py-3 text-xs leading-[1.8] text-muted-foreground">
        以上数据与案例均来自公安部、最高人民检察院、地方公安机关及高校保卫处的公开通报，仅用于反诈教育。本产品的诱导话术为原创创作，未复制任何真实案件的作案细节。
      </div>
    </section>
  );
}
