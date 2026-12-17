'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpen, ClipboardList, PhoneCall, type LucideIcon } from 'lucide-react';

interface EntryCard {
  id: 'cases' | 'guided' | 'hotline';
  title: string;
  kicker: string;
  hook: string;
  info: string;
  cta: string;
  pos: 'left' | 'center' | 'right';
  tone?: 'default' | 'danger';
  icon: LucideIcon;
  action: 'guided' | 'link' | 'tel';
  href?: string;
}

const CARDS: readonly EntryCard[] = [
  {
    id: 'cases',
    action: 'link',
    href: '/cases',
    title: '案例',
    kicker: '真实案例库 · 34 条公开通报',
    hook: '34 条公开通报，按诈骗信号归档。',
    info: '每条露出机构与日期；可用于核对你正在遇到的话术。',
    cta: '看案例',
    pos: 'left',
    icon: BookOpen,
  },
  {
    id: 'guided',
    action: 'guided',
    title: '六步',
    kicker: '带我一步步做 · 现在先停手',
    hook: '从停手到报警，一次只看一步，共 6 步。',
    info: '不用测、不用登录。按眼前的处境选下一步，勾选只存在你这台设备里。',
    cta: '开始六步',
    pos: 'center',
    icon: ClipboardList,
  },
  {
    id: 'hotline',
    action: 'tel',
    title: '96110',
    kicker: '紧急求助 · 拨打反诈专线',
    hook: '正在转账或已经转钱，先停手、先拨号。',
    info: '先拨打反诈专线 96110；已经转钱立刻联系银行冻结/止付。',
    cta: '立即拨打',
    pos: 'right',
    tone: 'danger',
    icon: PhoneCall,
  },
];

/** 求助页三卡入口：扇形叠放、悬停抬升展开信息、点击展开后执行对应操作。 */
export function SafecallEntryStack({ onStartGuided }: { onStartGuided: () => void }) {
  const router = useRouter();
  const [pressed, setPressed] = useState<EntryCard['id'] | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  function schedule(id: EntryCard['id'], action: () => void) {
    setPressed(id);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setPressed(null);
      action();
    }, 220);
  }

  function handleLinkClick(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    schedule('cases', () => router.push(href));
  }

  function handleTelClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    schedule('hotline', () => {
      window.location.href = 'tel:96110';
    });
  }

  function content(card: EntryCard) {
    const Icon = card.icon;
    const isDanger = card.tone === 'danger';
    return (
      <>
        <span
          aria-hidden
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--night-line)] bg-[var(--night-0)] text-[var(--moon-dim)]"
        >
          <Icon className="h-4 w-4" />
        </span>
        <span className="mt-4 block font-serif text-2xl font-semibold leading-tight text-[var(--moon)]">
          {card.title}
        </span>
        <span className="entry-card-reveal mt-auto block">
          <span className="block">
            <span className="entry-card-kicker block font-mono text-[11px] tracking-[0.14em] text-[var(--moon-faint)]">
              {card.kicker}
            </span>
            <span className="block text-[13px] leading-relaxed text-[var(--moon-dim)]">
              {card.hook}
            </span>
            <span className="block text-[12px] leading-relaxed text-[var(--moon-dim)]">
              {card.info}
            </span>
            <span
              className={`mt-3 inline-flex items-center gap-1 text-[12px] font-medium ${
                isDanger ? 'text-[var(--danger)]' : 'text-[var(--gold)]'
              }`}
            >
              {card.cta}
              <span aria-hidden>→</span>
            </span>
          </span>
        </span>
      </>
    );
  }

  return (
    <nav aria-label="求助入口：真实案例库、六步引导与紧急热线" className="entry-card-stack shrink-0">
      {CARDS.map(card => {
        const common = {
          'data-pos': card.pos,
          'data-tone': card.tone,
          'data-pressed': pressed === card.id ? 'true' : undefined,
          'aria-label': `${card.title}：${card.info}`,
          className: 'entry-card group text-left',
        };
        if (card.action === 'link') {
          return (
            <Link
              {...common}
              key={card.id}
              href={card.href ?? '/cases'}
              onClick={event => handleLinkClick(event, card.href ?? '/cases')}
            >
              {content(card)}
            </Link>
          );
        }
        if (card.action === 'tel') {
          return (
            <a {...common} key={card.id} href="tel:96110" onClick={handleTelClick}>
              {content(card)}
            </a>
          );
        }
        return (
          <button
            {...common}
            key={card.id}
            type="button"
            onClick={() => schedule('guided', onStartGuided)}
          >
            {content(card)}
          </button>
        );
      })}
    </nav>
  );
}
