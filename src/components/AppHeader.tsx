'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Keyboard, Milestone, Settings, ShieldAlert, Swords } from 'lucide-react';
import { useHeroVisibility } from '@/lib/hooks/useHeroVisibility';

// 顶部导航：一局棋的棋枰边线。
// 左：棋子标 + 名；中：演练场 / 测试卷 / 复盘 / 求助（danger-outline 常驻）；右：设置齿轮。
// 当前页 = --moon 文字 + 2px --moon-faint 下划线（金只留给 CTA 与结论，导航永不用金）。
// 移动端复用同一条顶部栏：隐藏品牌文字与次要导航，直接放入 4 个主 tab。

const NAV = [
  { href: '/about', label: '介绍' },
  { href: '/', label: '演练场' },
  { href: '/reverse-field', label: '反转场' },
  { href: '/quiz', label: '测试卷' },
  { href: '/scorecard', label: '复盘' },
];

const MOBILE_TABS = [
  { href: '/', label: '演练场', icon: Home },
  { href: '/reverse-field', label: '反转场', icon: Swords },
  { href: '/quiz', label: '测试卷', icon: Keyboard },
  { href: '/scorecard', label: '复盘', icon: Milestone },
  { href: '/safecall', label: '求助', icon: ShieldAlert, danger: true },
];

export function AppHeader() {
  const pathname = usePathname();
  const heroVisible = useHeroVisibility('home-hero', pathname);
  const lightHeader =
    pathname === '/reverse-field' || (pathname === '/' && !heroVisible);
  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/');

  return (
    <header
      data-header-theme={lightHeader ? 'light' : 'dark'}
      className="sticky top-0 z-20 border-b border-border bg-background/95"
    >
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4 sm:px-5 md:gap-4">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span
            aria-hidden
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius)] border border-[var(--moon-faint)] font-serif text-base font-semibold text-[var(--moon)]"
          >
            弈
          </span>
          <span className="hidden font-serif text-[15px] font-semibold tracking-tight text-[var(--moon)] sm:inline">
            反诈演练场
          </span>
        </Link>

        <nav aria-label="主导航" className="mx-auto hidden h-14 items-stretch gap-1 md:flex">
          {NAV.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center border-b-2 px-3 text-[14px] transition-colors ${
                  active
                    ? 'border-[var(--moon-faint)] text-[var(--moon)]'
                    : 'border-transparent text-[var(--moon-dim)] hover:border-[var(--night-line)] hover:text-[var(--moon)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/safecall"
            aria-current={isActive('/safecall') ? 'page' : undefined}
            className="ml-2 inline-flex items-center self-center rounded-[var(--radius)] border border-[var(--danger)] px-3 py-1.5 text-[14px] font-medium text-[var(--danger)] transition-colors hover:bg-[var(--danger-soft)]"
          >
            求助
          </Link>
        </nav>

        <nav
          aria-label="移动端主导航"
          className="flex h-14 min-w-0 flex-1 items-stretch justify-end md:hidden"
        >
          {MOBILE_TABS.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-w-0 flex-1 items-center justify-center gap-1 border-b-2 px-0.5 text-xs transition-colors ${
                  active
                    ? 'border-[var(--moon-faint)] text-[var(--moon)]'
                    : 'border-transparent text-[var(--moon-faint)] hover:text-[var(--moon)]'
                } ${item.danger ? 'text-[var(--danger)]' : ''}`}
              >
                <span className="hidden min-[360px]:inline-flex" aria-hidden>
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1">
          <Link
            href="/settings"
            aria-label="设置"
            title="设置"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius)] text-[var(--moon-dim)] transition-colors hover:bg-[var(--night-2)] hover:text-[var(--moon)] md:h-11 md:w-11"
          >
            <Settings className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
