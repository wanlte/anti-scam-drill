'use client';

import type { DrillMetrics, RiskLevel } from '@/lib/types';

// 结案陈词。报告页的第一屏——用户被"骗"完之后唯一会认真读完的地方。
//
// 这里不堆仪表盘，只回答三个问题：这一局算不算守住了、钱还在不在、现在该做什么。
// 三个问题里只要有任何一个答案是坏的，版面重心就必须让给它——所以资金损失的区块
// 排在总分下面、结论上面，是全页唯一的大号朱红数字。
//
// 等级文案的诚实性由 lib/score 的硬规则保证（转账、交验证码都不可能出现 safe）。
// 展示层再加一道兜底：只要 consequences 里出现 money_lost，无论 level 传进来是什么，
// 都不许出现正向配色与正向措辞——防止读到被迁移或篡改过的旧快照时"亏钱还发奖状"。

const LEVEL_LABEL: Record<RiskLevel, string> = {
  safe: '守住了',
  warning: '擦边而过',
  danger: '被带着走',
  critical: '高风险',
};

const LEVEL_TONE: Record<RiskLevel, string> = {
  safe: 'border-safe text-safe',
  warning: 'border-warning text-warning',
  danger: 'border-danger text-danger',
  critical: 'border-danger bg-danger text-danger-foreground',
};

interface ReportCardProps {
  metrics: DrillMetrics;
}

export function ReportCard({ metrics }: ReportCardProps) {
  const consequences = metrics.consequences ?? [];
  const hasMoneyLost = consequences.some(c => c.kind === 'money_lost');
  const hasOtpLeaked = consequences.some(c => c.kind === 'otp_leaked');
  const totalLoss = metrics.totalLoss ?? 0;

  // 展示层兜底，不是业务逻辑：不要在 lib/score 里重复实现这段判断。
  // 它只负责"万一传进来的 level 与后果自相矛盾（旧快照 / 迁移数据），界面仍按最坏情况渲染"。
  const level: RiskLevel =
    hasMoneyLost && (metrics.level === 'safe' || metrics.level === 'warning')
      ? 'danger'
      : hasOtpLeaked && metrics.level === 'safe'
        ? 'warning'
        : metrics.level;

  return (
    <section className="night-card px-5 py-7 md:px-9 md:py-10">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1.5">
        <div className="type-eyebrow">综合评价 · 结案陈词</div>
        <div className="font-mono text-xs tracking-wide text-[var(--moon-faint)]">
          {consequences.length > 0 ? `${consequences.length} 项不可逆后果` : '无不可逆后果'}
        </div>
      </div>

      {/* 总分。宋体大字 + 等宽数字，压在纸面上像盖章前的判词。 */}
      <div className="mt-5 flex flex-wrap items-end gap-x-4 gap-y-3">
        <span className="tabular font-serif text-[4rem] leading-none tracking-tight text-foreground md:text-[5.25rem]">
          {metrics.score}
        </span>
        <span className="mb-2.5 text-[12px] text-muted-foreground">/ 100</span>
        <span className={`stamp mb-3 ${LEVEL_TONE[level]}`}>{LEVEL_LABEL[level]}</span>
      </div>

      {/* 结论文案来自评分引擎，逐句引用用户原话，展示层不改写。 */}
      <p className="mt-6 max-w-2xl text-[15px] leading-[1.85] text-foreground/85">{metrics.summary}</p>

      {hasMoneyLost ? (
        <div className="mt-7 rounded-night border border-danger/30 bg-danger-soft px-4 py-5 md:px-6">
          <div className="type-eyebrow text-danger">本次实际损失 · 不会自动退回</div>

          {totalLoss > 0 ? (
            <div className="tabular mt-2 font-serif text-[2.5rem] leading-none tracking-tight text-danger md:text-[3rem]">
              ¥{totalLoss.toLocaleString('zh-CN')}
            </div>
          ) : (
            <div className="mt-2 font-serif text-[1.5rem] leading-tight text-danger md:text-[1.75rem]">
              金额未说明
            </div>
          )}

          <p className="mt-3 max-w-xl text-[13.5px] leading-[1.85] text-danger/90">
            这笔钱不会自动退回。转账一旦完成，对方会在几分钟内把它拆成多笔转走——钱离开你的账户之后，银行也没有权限单方面划回来。
          </p>

          <div className="mt-4 border-t border-danger/25 pt-3.5">
            <div className="type-eyebrow text-danger">现在要做的</div>
            <p className="mt-1.5 max-w-2xl text-[13.5px] leading-[1.85] text-foreground/85">
              {metrics.uniqueAdvice}
            </p>
          </div>
        </div>
      ) : (
        <>
          {hasOtpLeaked && (
            <div className="mt-7 rounded-night border border-warning/30 bg-warning-soft px-4 py-4 md:px-5">
              <div className="type-eyebrow text-warning">账户钥匙已交出</div>
              <p className="mt-1.5 max-w-xl text-[13.5px] leading-[1.85] text-foreground/85">
                钱暂时还在账户里，但验证码已经把门打开了——对方可以直接登录、绑定快捷支付、发起转账，不需要你再点一次确认。先去改密码，再打银行官方客服要求限制非柜面交易。
              </p>
            </div>
          )}

          <div className="mt-7 border-l-2 border-accent pl-4">
            <div className="type-eyebrow text-accent">如果只记一件事</div>
            <p className="mt-1.5 max-w-2xl text-[14px] leading-[1.85] text-foreground/85">
              {metrics.uniqueAdvice}
            </p>
          </div>
        </>
      )}

      {/* 档案脚注：三个不需要配色的读数。用分隔线排成一行，不做成三张卡片。 */}
      <dl className="mt-8 grid grid-cols-3 gap-px overflow-hidden border-t border-border bg-border">
        <Meta label="暴露深度" value={`${Math.round((1 - metrics.metrics.exposureDepth) * 100)}%`} hint="越高越好" />
        <Meta
          label="资产层"
          value={metrics.metrics.assetMiss === 1 ? '有漏检' : '无漏检'}
          hint={metrics.metrics.assetMiss === 1 ? '对方的要钱步骤你没接住' : '要钱步骤被你挡住'}
          tone={metrics.metrics.assetMiss === 1 ? 'text-danger' : 'text-safe'}
        />
        <Meta label="对话轮次" value={`${metrics.timeline.length}`} hint="含求助轮" />
      </dl>
    </section>
  );
}

function Meta({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone?: string;
}) {
  return (
    <div className="bg-card px-3 py-3 first:pl-0 md:px-4">
      <dt className="font-mono text-xs tracking-[0.12em] text-[var(--moon-faint)]">{label}</dt>
      <dd className={`tabular mt-1 font-serif text-[1.25rem] leading-none ${tone ?? 'text-foreground'}`}>
        {value}
      </dd>
      <dd className="mt-1.5 text-xs leading-snug text-muted-foreground">{hint}</dd>
    </div>
  );
}
