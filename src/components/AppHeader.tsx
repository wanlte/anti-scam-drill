'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Shield, Home, Users, FileText, Map, Info, Settings, Play, Trophy, Menu, X } from 'lucide-react';
import { RankBadge } from './RankBadge';
import { useState } from 'react';

// 全新顶部导航（替代原 layout.tsx 里平铺开的 5 个链接）。
// 设计思路：
//   - 左：品牌区（logo + 段位徽章小版）
//   - 中：分组导航（学习类一组，关于类一组，用分隔线区分）
//   - 右：主 CTA（开始演练）+ 设置齿轮

interface NavGroup {
  label: string;
  items: { href: string; label: string; icon: React.ReactNode }[];
}

const NAV: NavGroup[] = [
  {
    label: '学习',
    items: [
      { href: '/train', label: '演练', icon: <Play className="h-3.5 w-3.5" /> },
      { href: '/reverse', label: '反转', icon: <Users className="h-3.5 w-3.5" /> },
      { href: '/quiz', label: '测验', icon: <FileText className="h-3.5 w-3.5" /> },
    ],
  },
  {
    label: '了解',
    items: [
      { href: '/cases', label: '案例', icon: <Map className="h-3.5 w-3.5" /> },
      { href: '/about', label: '关于', icon: <Info className="h-3.5 w-3.5" /> },
    ],
  },
];

export function AppHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/');

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-card/80 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 py-3 flex items-center gap-4">
        {/* 左侧：品牌区 */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-primary transition group-hover:scale-105">
            <Shield className="h-4 w-4" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-semibold text-foreground">反诈演练场</span>
            <RankBadge compact />
          </div>
        </Link>

        {/* 中间：桌面端分组导航 */}
        <nav className="hidden md:flex items-center gap-1 mx-auto">
          {NAV.map((group, gi) => (
            <div key={group.label} className="flex items-center">
              {gi > 0 && <div className="mx-2 h-4 w-px bg-border" />}
              <div className="flex items-center gap-0.5">
                {group.items.map(item => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`inline-flex items-center gap-1.5 rounded-control px-2.5 py-1.5 text-sm transition ${
                        active
                          ? 'bg-primary/10 text-primary font-medium'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                      }`}
                    >
                      {item.icon}
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* 右侧：主 CTA + 设置齿轮 */}
        <div className="flex items-center gap-2 ml-auto">
          <Link
            href="/train"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-control bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark"
          >
            <Play className="h-3.5 w-3.5" />
            开始演练
          </Link>

          <Link
            href="/personas"
            className="hidden lg:inline-flex items-center gap-1.5 rounded-control border border-border bg-card px-2.5 py-1.5 text-xs text-muted-foreground transition hover:border-primary/40 hover:text-primary"
            title="画像"
          >
            <Users className="h-3.5 w-3.5" />
            画像
          </Link>

          <Link
            href="/settings"
            className="inline-flex items-center justify-center h-8 w-8 rounded-control text-muted-foreground hover:text-foreground hover:bg-muted transition"
            title="API 设置"
          >
            <Settings className="h-4 w-4" />
          </Link>

          {/* 移动端汉堡按钮 */}
          <button
            onClick={() => setMobileOpen(v => !v)}
            className="md:hidden inline-flex items-center justify-center h-8 w-8 rounded-control text-muted-foreground hover:text-foreground hover:bg-muted transition"
            aria-label="菜单"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* 移动端下拉 */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-card">
          <div className="mx-auto max-w-6xl px-4 py-3 space-y-3">
            {NAV.map(group => (
              <div key={group.label}>
                <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-1.5">
                  {group.label}
                </div>
                <div className="flex flex-wrap gap-1">
                  {group.items.map(item => {
                    const active = isActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`inline-flex items-center gap-1.5 rounded-control px-3 py-1.5 text-sm transition ${
                          active
                            ? 'bg-primary/10 text-primary font-medium'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                        }`}
                      >
                        {item.icon}
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
            <Link
              href="/train"
              onClick={() => setMobileOpen(false)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-control bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
            >
              <Play className="h-4 w-4" />
              开始演练
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
