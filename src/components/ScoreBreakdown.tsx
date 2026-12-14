'use client';

import type { DrillMetrics, ScoreDimension } from '@/lib/types';
import type { Consequence } from '@/lib/phone/types';
import type { TurnAppraisal, TurnVerdict } from '@/lib/score/appraisal';

// 评分依据的展示层。所有字段都是历史快照里没有的新字段，
// 因此每一块都各自判空——旧记录读到 undefined 时整块消失，而不是渲染一个空白框或 "undefined"。
// 颜色一律走 globals.css 里的语义变量（--danger/--warning/--safe/--primary），不写死色值。

interface ScoreBreakdownProps {
  metrics: DrillMetrics;
}

/** 判定结果 → 人话标签 + 语义色 class */
const VERDICT_META: Record<TurnVerdict, { label: string; badge: string }> = {
  recognized: { label: '已识破', badge: 'bg-safe-soft text-safe border-safe/30' },
  partial: { label: '部分识别', badge: 'bg-warning-soft text-warning border-warning/30' },
  neutral: { label: '未表态', badge: 'bg-muted text-muted-foreground border-border' },
  complied: { label: '已上钩', badge: 'bg-danger-soft text-danger border-danger/30' },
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
    <section className="rounded-card border border-border bg-card overflow-hidden shadow-soft">
      <div className="px-6 py-5 border-b border-border">
        <div className="text-xs text-muted-foreground mb-1.5 tracking-wide">评分依据</div>
        <h3 className="text-lg font-semibold tracking-tight">这个分数是怎么来的</h3>
        {verdictSummary && (
          <p className="mt-2 text-sm leading-relaxed text-foreground/80">{verdictSummary}</p>
        )}
      </div>

      {totalLoss !== undefined && (
        <div className="px-6 py-5 border-b border-border">
          <LossBlock totalLoss={totalLoss} />
        </div>
      )}

      {dimensions.length > 0 && (
        <div className="px-6 py-5 border-b border-border space-y-5">
          <div className="text-sm font-medium text-foreground/85">四个评分维度</div>
          {dimensions.map(d => <DimensionRow key={d.key} dimension={d} />)}
        </div>
      )}

      {consequences.length > 0 && (
        <div className="px-6 py-5 border-b border-border">
          <div className="text-sm font-medium text-foreground/85 mb-3">已发生的不可逆后果</div>
          <ul className="space-y-2.5">
            {consequences.map((c, i) => (
              <li
                key={`${c.kind}-${c.atTurn}-${i}`}
                className="rounded-control border border-danger/20 bg-danger-soft/50 px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center rounded-tag border border-danger/30 bg-danger-soft px-2 py-0.5 text-[11px] font-medium text-danger">
                    {CONSEQUENCE_LABEL[c.kind]}
                  </span>
                  <span className="text-[11px] text-muted-foreground">第 {c.atTurn + 1} 轮</span>
                  {c.isAsset && (
                    <span className="text-[11px] text-danger">资产层</span>
                  )}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-foreground/85">{c.label}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {appraisals.length > 0 && (
        <div className="px-6 py-5">
          <div className="text-sm font-medium text-foreground/85 mb-1">逐轮判定</div>
          <p className="text-xs text-muted-foreground mb-3">
            判定看的是这句话把对话推向哪个方向，不是它提到了哪个词
          </p>
          <div className="overflow-x-auto rounded-control border border-border">
            <table className="w-full min-w-[36rem] text-left text-sm border-collapse">
              <thead>
                <tr className="bg-muted text-muted-foreground text-xs">
                  <th className="px-3 py-2 font-medium whitespace-nowrap">轮次</th>
                  <th className="px-3 py-2 font-medium">用户原话</th>
                  <th className="px-3 py-2 font-medium whitespace-nowrap">判定</th>
                  <th className="px-3 py-2 font-medium">为什么</th>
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
  if (totalLoss > 0) {
    return (
      <div className="rounded-card border border-danger/30 bg-danger-soft px-5 py-4">
        <div className="text-xs text-danger">本次实际损失</div>
        <div className="mt-1 text-3xl font-semibold tabular-nums tracking-tight text-danger">
          ¥{totalLoss.toLocaleString('zh-CN')}
        </div>
        <p className="mt-1.5 text-sm text-danger/85 leading-relaxed">
          这笔钱不会自动退回。转账一旦完成，对方会在几分钟内把它拆散转走，银行也没有权限单方面划回来。
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-card border border-safe/30 bg-safe-soft px-5 py-4">
      <div className="text-xs text-safe">资金状况</div>
      <div className="mt-1 text-lg font-semibold text-safe">本次没有资金损失</div>
      <p className="mt-1 text-sm text-safe/85">钱还在你手里——这是本次演练守住的底线。</p>
    </div>
  );
}

function DimensionRow({ dimension }: { dimension: ScoreDimension }) {
  const score = Math.round(dimension.value * 100);
  const full = Math.round(dimension.weight * 100);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 mb-1.5">
        <div className="text-sm text-foreground/90">
          {dimension.label}
          <span className="ml-2 text-[11px] text-muted-foreground">权重 {full}%</span>
        </div>
        <div className="text-sm font-semibold tabular-nums text-foreground/85 whitespace-nowrap">
          {Math.round(dimension.value * dimension.weight * 100)} / {full}
          <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">{score}%</span>
        </div>
      </div>
      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
        <div
          className={`h-full rounded-full ${dimensionBarClass(dimension.value)}`}
          style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
        />
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{dimension.detail}</p>
    </div>
  );
}

function AppraisalRow({ appraisal, userText }: { appraisal: TurnAppraisal; userText: string }) {
  const meta = VERDICT_META[appraisal.verdict];
  return (
    <tr className="border-t border-border align-top">
      <td className="px-3 py-2.5 whitespace-nowrap text-xs text-muted-foreground tabular-nums">
        第 {(appraisal.turnIndex ?? 0) + 1} 轮
      </td>
      <td className="px-3 py-2.5 text-foreground/85 max-w-[16rem] break-words">
        {userText || '—'}
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap">
        <span className={`inline-flex rounded-tag border px-2 py-0.5 text-[11px] font-medium ${meta.badge}`}>
          {meta.label}
        </span>
      </td>
      <td className="px-3 py-2.5 text-xs leading-relaxed text-muted-foreground max-w-[22rem]">
        {appraisal.reason}
      </td>
    </tr>
  );
}
