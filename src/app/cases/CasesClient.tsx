'use client';

import { Fragment, useMemo, useState } from 'react';
import { ChevronRight, X, ExternalLink, BookOpenCheck, Brain, LogOut, Search } from 'lucide-react';
import { EVIDENCE_CASES, CASE_FAMILIES } from '@/data/cases';
import type { CaseAnalysis } from '@/data/cases';
import { SIGNAL_MAP } from '@/data/signals';
import type { SignalId } from '@/lib/types';

// 通报状态：只用通报标题里出现过的措辞，不推断金额或追回比例。
const REPORT_STATUS_LABEL: Record<CaseAnalysis['reportStatus'], string> = {
  interrupted: '已拦截止损',
  solved: '已侦破',
  loss_reported: '通报已造成损失',
};

/** 把「通报未披露」从灰色小字里拎出来——这是可信度的一部分，不该被悄悄带过。 */
function Disclosure({ text }: { text: string }) {
  const parts = text.split('通报未披露');
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {part}
          {i < parts.length - 1 && <span className="font-medium text-warning">通报未披露</span>}
        </Fragment>
      ))}
    </>
  );
}

export default function CasesClient() {
  const [family, setFamily] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => EVIDENCE_CASES.filter(c => {
    const familyMatch = family === 'all' || c.analysis.family === family;
    const q = query.trim().toLowerCase();
    const text = `${c.caseTitle} ${c.fraudType} ${c.region} ${c.victimProfile} ${c.keyRedFlags.join(' ')}`.toLowerCase();
    return familyMatch && (!q || text.includes(q));
  }), [family, query]);

  const openCase = openId ? EVIDENCE_CASES.find(c => c.id === openId) ?? null : null;

  return (
    <>
      {/* ================= 索引工具栏 ================= */}
      <div className="border-b border-border pb-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="搜索地区、人群、手法或破绽，例如：学生、屏幕共享、黄金"
            className="h-11 w-full rounded-control border border-input bg-card pl-10 pr-3.5 text-[13.5px] text-foreground placeholder:text-neutral-500 focus:border-primary focus:outline-none"
          />
        </div>

        {/* 行为族筛选：做成案卷标签，不做彩色胶囊。
            换行而不是横向滚动——18 个行为族滚动会让最后几个永远看不见，
            而这一页的信任来自"你能看到全部有哪些族"。 */}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={() => setFamily('all')}
            className={`h-9 shrink-0 rounded-tag border px-3 text-[12.5px] transition-colors ${
              family === 'all'
                ? 'border-primary bg-primary-soft font-medium text-foreground'
                : 'border-border bg-card text-muted-foreground hover:border-neutral-300 hover:text-foreground'
            }`}
          >
            全部 <span className="tabular ml-0.5 font-mono text-[11px]">{EVIDENCE_CASES.length}</span>
          </button>
          {CASE_FAMILIES.map(f => {
            const count = EVIDENCE_CASES.filter(c => c.analysis.family === f.id).length;
            const active = family === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setFamily(f.id)}
                className={`h-9 shrink-0 rounded-tag border px-3 text-[12.5px] transition-colors ${
                  active
                    ? 'border-primary bg-primary-soft font-medium text-foreground'
                    : 'border-border bg-card text-muted-foreground hover:border-neutral-300 hover:text-foreground'
                }`}
              >
                {f.label} <span className="tabular ml-0.5 font-mono text-[11px]">{count}</span>
              </button>
            );
          })}
        </div>

        {/* 当前检索口径：等宽小字，像卷宗首页的调卷记录 */}
        <div className="mt-3 font-mono text-[10.5px] tracking-wide text-neutral-500">
          索引结果 {String(filtered.length).padStart(2, '0')} 条 / 共 {EVIDENCE_CASES.length} 条 ·
          {family === 'all' ? ' 全部行为族' : ` ${CASE_FAMILIES.find(f => f.id === family)?.label ?? ''}`}
          {query.trim() ? ` · 关键词「${query.trim()}」` : ''}
        </div>
      </div>

      {/* ================= 案卷索引 =================
          一条案件 = 一条索引记录，不是一张卡片。
          容器只画一次边框，条目之间用 1px 分隔线；条目圆角为 0，
          这样它读起来像索引页而不是卡片墙。 */}
      <div className="mt-5 overflow-hidden rounded-card border border-border bg-card">
        {filtered.map((c, i) => (
          <button
            key={c.id}
            onClick={() => setOpenId(c.id)}
            className={`group flex w-full items-start gap-3 border-b border-border px-4 py-4 text-left transition-colors last:border-b-0 hover:bg-muted/60 md:gap-5 md:px-5 md:py-5 ${
              openId === c.id ? 'bg-muted/60' : ''
            }`}
          >
            {/* 栏 1：索引号。等宽、极淡，只用来定位，不争夺注意力 */}
            <span className="mt-0.5 w-11 shrink-0 font-mono text-[10.5px] leading-[1.5] tracking-[0.08em] text-neutral-300">
              No.{String(i + 1).padStart(2, '0')}
            </span>

            {/* 栏 2：档案式元信息 → 标题 → 摘要 → 来源 */}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10.5px] leading-[1.6] tracking-wide text-neutral-500">
                <span className="rounded-tag border border-border bg-muted px-1.5 py-px text-foreground/75">
                  {c.fraudType}
                </span>
                <span className="text-neutral-300">/</span>
                <span>{c.region}</span>
                <span className="text-neutral-300">/</span>
                <span className="tabular">{c.publishedAt}</span>
                <span className="text-neutral-300">/</span>
                <span>{c.analysis.familyLabel}</span>
              </div>

              <h3 className="mt-1.5 text-[15px] leading-[1.45] transition-colors group-hover:text-accent md:text-[15.5px]">
                {c.caseTitle}
              </h3>

              <p className="mt-1.5 max-w-[68ch] text-[13px] leading-[1.8] text-muted-foreground md:text-[13.5px]">
                {c.hook}
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10.5px] leading-[1.7] tracking-wide text-neutral-500">
                <span>{c.sourceName}</span>
                <span className="text-neutral-300">·</span>
                <Disclosure text={c.victimProfile} />
              </div>
            </div>

            {/* 栏 3：阅读入口。始终贴右，移动端只留箭头保证可发现性 */}
            <span className="mt-0.5 flex shrink-0 items-center gap-1 font-mono text-[10.5px] tracking-wide text-neutral-500 transition-colors group-hover:text-accent">
              <span className="hidden sm:inline">阅卷</span>
              <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>
        ))}

        {filtered.length === 0 && (
          <div className="px-4 py-16 text-center">
            <div className="font-serif text-[15px] text-foreground">索引里没有这一条</div>
            <p className="mx-auto mt-2 max-w-sm text-[13px] leading-[1.8] text-muted-foreground">
              换个关键词，或把行为族切回「全部」。案卷只收录有公开来源的通报，不做推测补全，所以检索不到就是这个地区暂时没有可引用的记录。
            </p>
            <button
              onClick={() => { setQuery(''); setFamily('all'); }}
              className="mt-5 h-10 rounded-control border border-border px-4 text-[13px] text-foreground transition-colors hover:border-neutral-300 hover:bg-muted"
            >
              清空筛选条件
            </button>
          </div>
        )}
      </div>

      {/* ================= 展开的一卷 ================= */}
      {openCase && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/45 p-4"
          onClick={() => setOpenId(null)}
        >
          <div
            className="relative my-8 w-full max-w-3xl rounded-card border border-border bg-card shadow-float"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setOpenId(null)}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-control text-neutral-500 transition-colors hover:bg-muted hover:text-foreground"
              aria-label="关闭"
            >
              <X className="h-[18px] w-[18px]" />
            </button>

            <div className="p-5 md:p-7">
              {/* 卷内抬头：编号与元信息先行，标题其次 */}
              <header className="border-b border-border pb-5 pr-10">
                <div className="font-mono text-[10.5px] tracking-[0.08em] text-neutral-500">
                  案卷编号 {openCase.id.replace('real-case-', 'RC-')} ·{' '}
                  {REPORT_STATUS_LABEL[openCase.analysis.reportStatus]}
                </div>
                <h2 className="mt-2.5 text-xl leading-snug md:text-[1.4rem]">{openCase.caseTitle}</h2>

                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-[10.5px] tracking-wide text-neutral-500">
                  <span className="rounded-tag border border-border bg-muted px-1.5 py-px text-foreground/75">
                    {openCase.fraudType}
                  </span>
                  <span>{openCase.region}</span>
                  <span className="text-neutral-300">/</span>
                  <span className="tabular">{openCase.publishedAt}</span>
                  <span className="text-neutral-300">/</span>
                  <span>{openCase.analysis.familyLabel}</span>
                </div>

                <p className="mt-3 text-[13px] leading-[1.8] text-muted-foreground">
                  受害画像：<Disclosure text={openCase.victimProfile} />
                </p>

                <a
                  href={openCase.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-foreground transition-colors hover:text-accent"
                >
                  来源：{openCase.sourceName}
                  <span className="font-mono text-[10.5px] text-neutral-500">查看通报原文</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </header>

              {/* 原文摘录放在最前。可信度是这一页的第一顺位，
                  不藏到文末当附录——读者需要先看到"这是通报里写的"。 */}
              <section className="mt-5">
                <div className="flex items-center gap-2">
                  <span className="stamp">原文摘录</span>
                  <span className="font-mono text-[10.5px] tracking-wide text-neutral-500">
                    逐字摘自通报 · 非完整原文 · 分析内容不冒充案件原话
                  </span>
                </div>
                <blockquote className="paper-sunk mt-2.5 p-4 text-[13.5px] leading-[1.85] text-foreground/85">
                  {openCase.evidenceQuote}
                </blockquote>
                <p className="mt-2.5 border-l-2 border-border pl-3 text-[12.5px] leading-[1.8] text-muted-foreground">
                  <span className="font-mono text-[10.5px] tracking-wide text-neutral-500">官方提示 / </span>
                  {openCase.officialTip}
                </p>
              </section>

              {/* 结构分析：明确标注这是我们做的归纳，不是通报原文 */}
              <section className="mt-7 border-t border-border pt-5">
                <div className="type-eyebrow">结构分析 · 非通报原文</div>
                <h3 className="mt-1.5 flex items-center gap-2 text-[15px]">
                  <Brain className="h-4 w-4 text-accent" />
                  为什么这套话术会生效
                </h3>
                <p className="mt-2.5 text-[13.5px] leading-[1.85] text-foreground/85">
                  {openCase.analysis.whyItWorks}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10.5px] tracking-wide text-neutral-500">心理机制</span>
                  {openCase.analysis.principles.map(p => (
                    <span
                      key={p}
                      className="rounded-tag border border-border bg-muted px-1.5 py-0.5 text-[11px] text-foreground/80"
                    >
                      {p}
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-[12.5px] leading-[1.8] text-muted-foreground">
                  <span className="font-mono text-[10.5px] tracking-wide text-neutral-500">需求入口 / </span>
                  {openCase.analysis.needs}
                </p>
              </section>

              {/* 五阶段：编号 + 分隔线，条目之间不再套卡 */}
              <section className="mt-7 border-t border-border pt-5">
                <div className="type-eyebrow">话术链</div>
                <h3 className="mt-1.5 flex items-center gap-2 text-[15px]">
                  <BookOpenCheck className="h-4 w-4 text-accent" />
                  五阶段话术链与退出点
                </h3>
                <div className="mt-3 border-t border-border">
                  {openCase.analysis.chain.map((stage, i) => (
                    <div key={stage.id} className="border-b border-border py-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-[10.5px] tracking-wider text-neutral-300">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <span className="text-[13.5px] font-semibold text-foreground">{stage.label}</span>
                        </div>
                        <div className="flex flex-wrap justify-end gap-1">
                          {stage.signals.map((sid: SignalId) => (
                            <span
                              key={sid}
                              className="rounded-tag bg-warning-soft px-1.5 py-0.5 text-[10px] text-warning"
                            >
                              {SIGNAL_MAP[sid]?.label ?? sid}
                            </span>
                          ))}
                        </div>
                      </div>
                      <p className="mt-1.5 text-[13px] leading-[1.8] text-foreground/80">{stage.tactic}</p>
                      <p className="mt-1.5 flex items-start gap-1.5 text-[12.5px] leading-[1.75] text-safe">
                        <LogOut className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                          <strong className="font-semibold">退出点：</strong>
                          {stage.exit}
                        </span>
                      </p>
                    </div>
                  ))}
                </div>
                <p className="mt-2 font-mono text-[10.5px] leading-relaxed tracking-wide text-neutral-500">
                  以上五阶段为防御视角的行为结构归纳，不表示该案件在通报中逐字出现了每个阶段。
                </p>
              </section>

              {/* 四要素：定义列表 + 分隔线，替代 2×2 卡片 */}
              <section className="mt-7 border-t border-border pt-5">
                <div className="type-eyebrow">作案要素</div>
                <dl className="mt-2 grid gap-x-8 sm:grid-cols-2">
                  {[
                    ['接触渠道', openCase.channel],
                    ['资金与利益路径', openCase.moneyPath],
                    ['建立信任的手法', openCase.trustTactic],
                    ['施压方式', openCase.pressureTactic],
                  ].map(([label, value]) => (
                    <div key={label} className="border-b border-border py-3">
                      <dt className="font-mono text-[10.5px] tracking-wide text-neutral-500">{label}</dt>
                      <dd className="mt-1 text-[13px] leading-[1.8] text-foreground/85">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              {/* 可疑点：编号列表，不缩进成圆点 */}
              <section className="mt-7 border-t border-border pt-5">
                <div className="type-eyebrow">通报披露的可疑点</div>
                <ul className="mt-2">
                  {openCase.keyRedFlags.map((flag, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-3 border-b border-border py-2.5 last:border-b-0"
                    >
                      <span className="mt-0.5 shrink-0 font-mono text-[10.5px] tracking-wider text-neutral-300">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="text-[13px] leading-[1.8] text-foreground/85">{flag}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <p className="mt-6 border-t border-border pt-3 font-mono text-[10.5px] leading-relaxed tracking-wide text-neutral-500">
                本卷仅用于识骗与防守训练。原文摘录与官方提示版权归原发布机构所有。
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
