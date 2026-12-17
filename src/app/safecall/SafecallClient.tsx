'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useMountState } from '@/lib/hooks/useMountState';
import { Button, buttonClass } from '@/components/ui/button';
import { NightCard } from '@/components/ui/night-card';
import { Notice } from '@/components/ui/notice';
import { Checklist } from '@/components/ui/checklist';
import { Disclosure } from '@/components/ui/disclosure';
import { ProgressBar } from '@/components/ui/progress-bar';
import { SafecallEntryStack } from '@/components/safecall/entry-card-stack';
import {
  loadChecklist,
  toggleChecklistStep,
  type ChecklistRecord,
} from '@/lib/safecall/storage';

const STEPS: Array<{ id: string; label: string }> = [
  { id: 'stop', label: '停下所有回应：不回复、不解释、不按对方说的做' },
  { id: 'protect', label: '守住钱和验证码：不转账、不扫码、不点链接、不共享屏幕' },
  { id: 'freeze', label: '如果已经转钱：立刻联系银行或支付平台申请冻结/止付' },
  { id: 'call', label: '拨打 96110 反诈专线，或 110 报警' },
  { id: 'keep', label: '保存证据：聊天记录、转账凭证、对方号码与账号' },
  { id: 'tell', label: '告诉一位能立刻陪着你的人，别再独自扛着' },
];

function fmtTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function SafecallClient() {
  const [checklist, setChecklist] = useMountState<ChecklistRecord>(loadChecklist, {
    checked: [],
    stamps: {},
  });
  const [mode, setMode] = useState<'landing' | 'guided'>('landing');
  const [stepIndex, setStepIndex] = useState(0);
  const [finished, setFinished] = useState(false);

  const items = useMemo(
    () =>
      STEPS.map(step => ({
        id: step.id,
        label: step.label,
        done: checklist.checked.includes(step.id),
        at:
          checklist.stamps[step.id] !== undefined
            ? `已办 · ${fmtTime(checklist.stamps[step.id])}`
            : undefined,
      })),
    [checklist],
  );

  function startGuided() {
    setMode('guided');
    setStepIndex(0);
    setFinished(false);
  }

  function advance() {
    const current = STEPS[stepIndex];
    if (current && !checklist.checked.includes(current.id)) {
      setChecklist(toggleChecklistStep(current.id));
    }
    if (stepIndex >= STEPS.length - 1) {
      setFinished(true);
      return;
    }
    setStepIndex(i => i + 1);
  }

  if (mode === 'landing') {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <section className="reveal">
          <p className="type-eyebrow text-[var(--danger)]">先停手</p>
          <h1 className="type-h2 mt-2 text-[var(--moon)]">现在，先别继续操作。</h1>
          <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-[var(--moon-dim)]">
            对方越催，越慢一步。不用测、不用登录，按你现在的情况选一个入口。
          </p>
        </section>

        <SafecallEntryStack onStartGuided={startGuided} />

        <p className="text-xs text-[var(--moon-dim)]">转账前发现不对劲，先停下来。</p>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-5">
        <div>
          <Button variant="text" size="sm" onClick={() => setMode('landing')}>
            ← 返回求助
          </Button>
        </div>
        <NightCard eyebrow="六步清单" title="这六步，先照着做">
          <Checklist
            items={items}
            onToggle={id => setChecklist(toggleChecklistStep(id))}
          />
        </NightCard>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href="tel:96110"
            className={buttonClass({ variant: 'primary', size: 'md', tone: 'danger' })}
          >
            拨打 96110
          </a>
          <Link href="/cases" className={buttonClass({ variant: 'outline', size: 'md' })}>
            看真实案例库
          </Link>
        </div>

        <Disclosure
          items={[
            {
              id: 'aftercare',
              title: '善后：这口气缓不过来时',
              content: (
                <div className="flex flex-col gap-2 text-sm leading-relaxed text-[var(--moon-dim)]">
                  <p>
                    如果事后一直自责、睡不好、反复回想，可以拨打 <strong className="text-[var(--moon)]">12356</strong>{' '}
                    心理援助热线，找专业的人说一下。
                  </p>
                  <p>
                    被骗不是因为你笨。骗局是照着人的反应设计的；需要做的是止损、报警、把经历说出来。
                  </p>
                </div>
              ),
            },
          ]}
        />

        <Notice tone="warning" title="追回的钱，是第二次被骗的入口">
          任何声称能「帮你追回损失」、要你先交保证金/服务费/解冻费的，一律不要相信。真正能走的是报警、银行和正规司法渠道。
        </Notice>

        <div className="flex flex-wrap gap-3">
          <Button variant="outline" size="md" onClick={startGuided}>
            从头再看一遍
          </Button>
          <Link href="/#wall" className={buttonClass({ variant: 'text', size: 'md' })}>
            去演练场挑一剂
          </Link>
        </div>
      </div>
    );
  }

  const current = STEPS[stepIndex];
  const currentItem = items[stepIndex];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <Button variant="text" size="sm" onClick={() => setMode('landing')}>
          ← 返回求助
        </Button>
        <a href="tel:96110" className="text-xs font-medium text-[var(--danger)] underline underline-offset-4">
          紧急拨打 96110
        </a>
      </div>

      <NightCard pad={24}>
        <ProgressBar
          current={stepIndex}
          total={STEPS.length}
          label={`第 ${stepIndex + 1} / ${STEPS.length} 步`}
          showCount={false}
        />
        <p className="type-eyebrow mt-6">现在只做这一件</p>
        <h1 className="type-h2 mt-2 text-[var(--moon)]">{current.label}</h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--moon-dim)]">
          做完再点下一步；勾选只存在你这台设备里。
        </p>
        <div className="mt-5">
          <Checklist
            items={[currentItem]}
            onToggle={id => setChecklist(toggleChecklistStep(id))}
          />
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--night-line)] pt-4">
          <Button
            variant="outline"
            size="md"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex(i => Math.max(0, i - 1))}
          >
            上一步
          </Button>
          <Button variant="primary" size="md" onClick={advance}>
            {stepIndex === STEPS.length - 1 ? '完成' : '下一步'}
          </Button>
        </div>
      </NightCard>
    </div>
  );
}
