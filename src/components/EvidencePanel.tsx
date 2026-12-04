import type { Scenario } from '@/lib/types';

// 演练结束后揭晓"这个场景到底对应哪类真实诈骗"，并摊开权威数据支撑。
// 只在报告页出现——演练过程中完全隐藏，这是盲抽设计的一部分。

export function EvidencePanel({ scenario }: { scenario: Scenario }) {
  const { evidence } = scenario;

  return (
    <section className="rounded-xl border border-border bg-card p-5 space-y-5">
      <div>
        <div className="text-xs text-neutral-500 mb-1">场景揭晓 · 真实数据支撑</div>
        <h2 className="text-lg font-semibold">{scenario.title}</h2>
        <p className="text-sm text-neutral-600 mt-1">{evidence.fraudType}</p>
        <p className="text-xs text-neutral-500 mt-1">{evidence.rank}</p>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-2">关键数据</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {evidence.stats.map((s, i) => (
            <div key={i} className="rounded-lg bg-neutral-50 p-3">
              <div className="text-xs text-neutral-500 mb-1">{s.label}</div>
              <div className="text-sm font-medium text-neutral-900 leading-snug">{s.value}</div>
              <div className="text-xs text-neutral-500 mt-2">
                {s.source} · {s.date}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-2">公开通报的真实案例</h3>
        <ul className="space-y-2 text-sm text-neutral-700 leading-relaxed">
          {evidence.realCases.map((c, i) => (
            <li key={i} className="border-l-2 border-border pl-3">
              {c}
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-2">官方防范提示</h3>
        <ul className="list-disc list-inside space-y-1 text-sm text-neutral-700 leading-relaxed">
          {evidence.authorityTips.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      </div>

      <div className="rounded-lg bg-neutral-100 p-3 text-xs text-neutral-600 leading-relaxed">
        以上数据与案例均来自公安部、最高人民检察院、地方公安机关及高校保卫处的公开通报，
        仅用于反诈教育。本产品的诱导话术为原创创作，未复制任何真实案件的作案细节。
      </div>
    </section>
  );
}
