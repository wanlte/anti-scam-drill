'use client';

import type { DrillMetrics, ScoreDimension } from '@/lib/types';
import type { Consequence } from '@/lib/phone/types';
import type { TurnAppraisal, TurnVerdict } from '@/lib/score/appraisal';

// 评分依据的展示层。所有字段都是历史快照里没有的新字段，
// 因此每一块都各自判空——旧记录读到 undefined 时整块消失，而不是渲染一个空白框或 "undefined"。
//
// 呈现方式：横向对比条 + 大字分数。四维等长对齐才比得出来，
// 所以每行固定"标签 96px / 数字 / 条"三段，条是 4px 实色，不用圆角胶囊、不用渐变。

interface ScoreBreakdownProps {
  metrics: DrillMetrics;
}

/** 判定结果 → 人话标签 + 语义色。徽章走 .stamp 的写法（方框、字距），不是彩色胶囊。 */
const VERDICT_META: Record<TurnVerdict, { label: string; cls: string; bar: string }> = {
  recognized: { label: '已识破', cls: 'border-safe/60 text-safe', bar: 'bg-safe' },
  partial: { label: '部分识别', cls: 'border-warning/60 text-warning', bar: 'bg-warning' },
  neutral: { label: '未表态', cls: 'border-border text-muted-foreground', bar: 'bg-[var(--moon-faint)]' },
  complied: { label: '已上钩', cls: 'border-danger/60 text-danger', bar: 'bg-danger' },
};

/** 后果类型 → 人话标签。kind 是代码枚举，直接上屏等于让评委读源码 */
const CONSEQUENCE_LABEL: Record<Consequence['kind'], string> = {
  money_lost: '资金损失',
  otp_leaked: '验证码泄露',
  app_installed: '安装远控 / 共享屏幕',
  contact_added: '添加好友',
  info_leaked: '信息泄露',
};

function dimensionBarClass(value: number): string {
  if (value >= 0.7) return 'bg-safe';
  if (value >= 0.4) return 'bg-warning';
  return 'bg-danger';
}

export function ScoreBreakdown({ metrics }: ScoreBreakdownProps) {
  const dimensions = metrics.dimensions ?? [];
  const consequences = metrics.consequences ?? [];
  const appraisals = metrics.appraisals ?? [];
  const totalLoss = metrics.totalLoss;
  const verdictSummary = metrics.verdictSummary;
  // 原话只存在 timeline 里（appraisal 只带 evidence 片段），按轮次关联后才能在判定表里 display 原话
  const userTextByTurn = new Map(metrics.timeline.map(t => [t.turnIndex, t.userText]));

  const hasContent =
    !!verdictSummary ||
    totalLoss !== undefined ||
    dimensions.length > 0 ||
    consequences.length > 0 ||
    appraisals.length > 0;

  // 旧快照一个字段都没有时，整块不渲染
  if (!hasContent) return null;

  return (
    <section className="night-card overflow-hidden">
      <header className="border-b border-border px-5 pb-5 pt-6 md:px-9">
        <div className="type-eyebrow">评分依据</div>
        <h2 className="type-h2 mt-2">这个分数是怎么算出来的</h2>
        {verdictSummary && (
          <p className="mt-2.5 max-w-2xl text-[13.5px] leading-[1.85] text-muted-foreground">
            {verdictSummary}
          </p>
        )}
      </header>

      {totalLoss !== undefined && (
        <div className="border-b border-border px-5 py-6 md:px-9">
          <LossBlock totalLoss={totalLoss} />
        </div>
      )}

      {dimensions.length > 0 && (
        <div className="border-b border-border px-5 py-6 md:px-9">
          <div className="mb-1 flex items-baseline justify-between gap-3">
            <div className="type-eyebrow">四个维度</div>
            <div className="font-mono text-xs tracking-wide text-[var(--moon-faint)]">
              得分 / 该维度满分
            </div>
          </div>
          <div className="mt-4 space-y-5">
            {dimensions.map(d => (
              <DimensionRow key={d.key} dimension={d} />
            ))}
          </div>
        </div>
      )}

      {consequences.length > 0 && (
        <div className="border-b border-border px-5 py-6 md:px-9">
          <div className="type-eyebrow">已发生的不可逆后果</div>
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
            下面每一条都不会因为后面表现好而撤销。
          </p>
          <ul className="mt-4 divide-y divide-border border-y border-border">
            {consequences.map((c, i) => (
              <li
                key={`${c.kind}-${c.atTurn}-${i}`}
                className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-3"
              >
                <span className="inline-flex items-center rounded-night border border-danger/50 px-1.5 py-0.5 text-xs font-semibold tracking-[0.06em] text-danger">
                  {CONSEQUENCE_LABEL[c.kind]}
                </span>
                <span className="font-mono text-xs text-[var(--moon-faint)]">
                  第 {c.atTurn + 1} 轮
                </span>
                {c.isAsset && (
                  <span className="font-mono text-xs text-danger">资产层</span>
                )}
                <span className="w-full text-[13.5px] leading-[1.8] text-foreground/85 sm:w-auto sm:flex-1">
                  {c.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {appraisals.length > 0 && (
        <div className="px-5 py-6 md:px-9">
          <div className="type-eyebrow">逐轮判定</div>
          <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-muted-foreground">
            判定看的是这句话把对话推向哪个方向，不是它提到了哪个词。
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[38rem] border-collapse text-left">
              <thead>
                <tr className="border-b border-border">
                  <th className="type-eyebrow py-2 pr-3 whitespace-nowrap font-semibold">轮次</th>
                  <th className="type-eyebrow px-3 py-2 font-semibold">用户原话</th>
                  <th className="type-eyebrow px-3 py-2 whitespace-nowrap font-semibold">判定</th>
                  <th className="type-eyebrow pl-3 py-2 font-semibold">为什么</th>
                </tr>
              </thead>
              <tbody>
                {appraisals.map(a => (
                  <AppraisalRow
                    key={a.turnIndex ?? 0}
                    appraisal={a}
                    userText={a.turnIndex !== undefined ? (userTextByTurn.get(a.turnIndex) ?? '') : ''}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

function LossBlock({ totalLoss }: { totalLoss: number }) {
  // 亏了钱：全站只在这里用最大的字号。它必须比总分更刺眼——
  // 总分是评价，金额是已经发生的事实。
  if (totalLoss > 0) {
    return (
      <div className="rounded-night border border-danger/30 bg-danger-soft px-4 py-5 md:px-6">
        <div className="type-eyebrow text-danger">本次实际损失</div>
        <div className="tabular mt-2 font-serif text-[2.5rem] leading-none tracking-tight text-danger">
          ¥{totalLoss.toLocaleString('zh-CN')}
        </div>
        <p className="mt-3 max-w-2xl text-[13.5px] leading-[1.85] text-danger/90">
          这笔钱不会自动退回。转账一旦完成，对方会在几分钟内拆散转走，银行没有权限单方面划回来。
          现在就打 110 / 96110 报案，并拨打银行卡背面的官方客服电话申请紧急止付。
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-night border border-danger/30 bg-danger-soft px-4 py-4 md:px-6">
      <div className="type-eyebrow text-danger">资金状况：金额未说明</div>
      <p className="mt-2 max-w-2xl text-[13.5px] leading-[1.85] text-danger/90">
        你说了已经转出去，但没有说明金额。这种情况按最坏情况计分——
        先查银行流水确认实际出去多少，这一步比自责重要。
      </p>
    </div>
  );
}

function DimensionRow({ dimension }: { dimension: ScoreDimension }) {
  const score = Math.round(dimension.value * 100);
  const full = Math.round(dimension.weight * 100);
  const earned = Math.round(dimension.value * dimension.weight * 100);

  return (
    <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-2 md:grid-cols-[7.5rem_5.5rem_1fr]">
      <div className="text-[13.5px] font-medium leading-snug text-foreground">
        {dimension.label}
        <span className="ml-2 font-mono text-xs font-normal text-[var(--moon-faint)]">
          {full}%
        </span>
      </div>

      {/* 大字分数：拿到的分 / 该维度满分。宋体让数字像铅字，不是仪表盘读数。 */}
      <div className="tabular flex items-baseline gap-1 whitespace-nowrap md:justify-end">
        <span className="font-serif text-[1.5rem] leading-none text-foreground">{earned}</span>
        <span className="text-xs text-[var(--moon-faint)]">/{full}</span>
      </div>

      <div className="col-span-2 md:col-span-1">
        <div className="h-1 w-full bg-muted">
          <div
            className={`h-full ${dimensionBarClass(dimension.value)}`}
            style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
          />
        </div>
        <p className="mt-2 text-[12px] leading-[1.75] text-muted-foreground">{dimension.detail}</p>
      </div>
    </div>
  );
}

function AppraisalRow({ appraisal, userText }: { appraisal: TurnAppraisal; userText: string }) {
  const meta = VERDICT_META[appraisal.verdict];
  return (
    <tr className="border-b border-border align-top last:border-b-0">
      <td className="py-3 pr-3 whitespace-nowrap font-mono text-xs text-[var(--moon-faint)]">
        {String((appraisal.turnIndex ?? 0) + 1).padStart(2, '0')}
      </td>
      <td className="max-w-[15rem] break-words px-3 py-3 text-[13px] leading-[1.75] text-foreground/85">
        {userText || '—'}
      </td>
      <td className="whitespace-nowrap px-3 py-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-night border px-1.5 py-0.5 text-xs font-semibold tracking-[0.06em] ${meta.cls}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${meta.bar}`} aria-hidden />
          {meta.label}
        </span>
      </td>
      <td className="max-w-[22rem] py-3 pl-3 text-[12px] leading-[1.75] text-muted-foreground">
        {appraisal.reason}
      </td>
    </tr>
  );
}
