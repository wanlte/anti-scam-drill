'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Home, Keyboard, Milestone, Repeat2, Settings, ShieldAlert, Swords } from 'lucide-react';

// 顶部导航：Lucian #321 胶囊轨道 + 弹性滑动指示块 + 色块覆盖转场。
// 左：棋子标 + 名；中：胶囊导航（介绍/演练场/反转场/测试卷/复盘）+ 求助 danger 常驻；右：设置齿轮。
// 点击导航先升起色块盖住，路由落定后再上移揭开，转场期间锁定重复点击。
// 移动端复用同一条顶部栏：隐藏品牌文字与胶囊，直接放入 4 个主 tab。

const NAV = [
  { href: '/', label: '介绍' },
  { href: '/train', label: '演练场' },
  { href: '/reverse-field', label: '反转场' },
  { href: '/quiz', label: '测试卷' },
  { href: '/scorecard', label: '复盘' },
];

const MOBILE_TABS = [
  { href: '/', label: '介绍', icon: Home },
  { href: '/train', label: '演练场', icon: Swords },
  { href: '/reverse-field', label: '反转场', icon: Repeat2 },
  { href: '/quiz', label: '测试卷', icon: Keyboard },
  { href: '/scorecard', label: '复盘', icon: Milestone },
  { href: '/safecall', label: '求助', icon: ShieldAlert, danger: true },
];

type CoverPhase = 'idle' | 'cover' | 'lift';

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();

  // 全站已统一为演练场暖白浅色风格（body 挂 .lv），顶栏恒定浅色。
  const lightHeader = true;
  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/');

  const navRef = useRef<HTMLElement>(null);
  const [marker, setMarker] = useState({ left: 0, width: 0 });
  const [phase, setPhase] = useState<CoverPhase>('idle');
  const [coverLabel, setCoverLabel] = useState('');
  const busyRef = useRef(false);
  const targetRef = useRef<string>('');

  // 指示块跟随当前激活项：测量其相对胶囊轨道的偏移与宽度
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const links = nav.querySelectorAll<HTMLAnchorElement>('[data-nav-link]');
    const activeIdx = NAV.findIndex((item) => isActive(item.href));
    const el = links[activeIdx < 0 ? 0 : activeIdx];
    if (el) setMarker({ left: el.offsetLeft, width: el.offsetWidth });
    // isActive 只依赖 pathname，无需列入依赖
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // 路由落定后揭开色块，再复位到下方待命，解锁重复点击
  useEffect(() => {
    if (!busyRef.current || pathname !== targetRef.current) return;
    const liftTimer = window.setTimeout(() => {
      setPhase('lift');
      const resetTimer = window.setTimeout(() => {
        setPhase('idle');
        busyRef.current = false;
      }, 600);
      return () => window.clearTimeout(resetTimer);
    }, 60);
    return () => window.clearTimeout(liftTimer);
  }, [pathname]);

  // 拦截导航点击：先覆盖再跳转；系统减弱动态效果时走原生跳转
  function go(
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    label: string
  ) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (href === pathname || busyRef.current) {
      event.preventDefault();
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    event.preventDefault();
    busyRef.current = true;
    targetRef.current = href;
    setCoverLabel(label);
    setPhase('cover');
    window.setTimeout(() => router.push(href), 520);
  }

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
            玄弈 <span className="font-sans text-[12px] font-normal text-[var(--moon-faint)]">/ 反诈演练场</span>
          </span>
        </Link>

        <nav ref={navRef} aria-label="主导航" className="nav-pill mx-auto hidden h-10 items-stretch md:flex">
          <span className="nav-pill__marker" aria-hidden style={{ left: marker.left, width: marker.width }} />
          {NAV.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                data-nav-link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => go(e, item.href, item.label)}
                className={`nav-pill__link inline-flex items-center ${active ? 'is-on' : ''}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/safecall"
          aria-current={isActive('/safecall') ? 'page' : undefined}
          onClick={(e) => go(e, '/safecall', '求助')}
          className="ml-2 hidden shrink-0 rounded-[var(--radius)] border border-[var(--danger)] px-3 py-1.5 text-[14px] font-medium text-[var(--danger)] transition-colors hover:bg-[var(--danger-soft)] md:inline-flex"
        >
          求助
        </Link>

        <nav
          aria-label="移动端主导航"
          className="mobile-tab-scroll flex h-14 min-w-0 flex-1 items-stretch justify-start gap-0.5 overflow-x-auto md:hidden"
        >
          {MOBILE_TABS.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-w-[66px] shrink-0 items-center justify-center gap-1 whitespace-nowrap border-b-2 px-2 text-xs transition-colors ${
                  active
                    ? 'border-[var(--moon-faint)] text-[var(--moon)]'
                    : 'border-transparent text-[var(--moon-faint)] hover:text-[var(--moon)]'
                } ${item.danger ? 'text-[var(--danger)]' : ''}`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>{item.label}</span>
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

      {/* #321 色块覆盖转场层：idle 停在视口下方，cover 升起盖住，lift 上移揭开 */}
      <div
        className={`nav-cover ${phase === 'cover' ? 'is-cover' : phase === 'lift' ? 'is-lift' : ''}`}
        aria-hidden="true"
      >
        <span className="nav-cover__label">{coverLabel}</span>
      </div>
    </header>
  );
}
