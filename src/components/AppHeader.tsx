'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Shield, Play, Users, FileText, Map, Info, Settings, Menu, X } from 'lucide-react';
import { RankBadge } from './RankBadge';
import { useState } from 'react';

// 顶部导航：卷宗的书脊。
// 设计思路：
//   - 定高 56px，一条横贯页面的书脊，不是工具条
//   - 实色宣纸底 + 1px 折痕线收边，不用毛玻璃（半透明是 SaaS 语言）
//   - 当前页用底部朱砂下划线标记，不用胶囊高亮——胶囊是"标签页"，
//     下划线是"索引"，更像一本被翻开的册子
//   - 左：品牌区（logo + 段位小版）；中：分组导航；右：主 CTA + 设置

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
    <header className="sticky top-0 z-20 border-b border-border bg-background/95">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        {/* 左侧：品牌区。logo 方块是墨印章，不是圆角应用图标 */}
        <Link href="/" className="group flex shrink-0 items-center gap-2.5">
          <div className="inline-flex h-8 w-8 items-center justify-center rounded-control bg-primary text-primary-foreground transition-colors group-hover:bg-primary-dark">
            <Shield className="h-4 w-4" />
          </div>
          <div className="flex flex-col justify-center gap-0.5 leading-none">
            <span className="text-[13.5px] font-semibold tracking-tight text-foreground">
              反诈演练场
            </span>
            <RankBadge compact />
          </div>
        </Link>

        {/* 中间：桌面端分组导航。当前页由底部朱砂线标记 */}
        <nav className="mx-auto hidden h-14 items-stretch md:flex">
          {NAV.map((group, gi) => (
            <div key={group.label} className="flex items-stretch">
              {gi > 0 && <div className="my-4 mx-2 w-px bg-border" />}
              <div className="flex items-stretch gap-0.5">
                {group.items.map(item => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={`inline-flex items-center gap-1.5 border-b-2 px-2.5 text-[13.5px] transition-colors ${
                        active
                          ? 'border-accent font-medium text-foreground'
                          : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground'
                      }`}
                    >
                      <span className={active ? 'text-accent' : undefined}>{item.icon}</span>
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* 右侧：主 CTA + 画像入口 + 设置 */}
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/train"
            className="hidden h-9 items-center gap-1.5 rounded-control bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary-dark sm:inline-flex"
          >
            <Play className="h-3.5 w-3.5" />
            开始演练
          </Link>

          <Link
            href="/personas"
            className="hidden h-9 items-center gap-1.5 rounded-control border border-border px-2.5 text-[12.5px] text-muted-foreground transition-colors hover:border-neutral-300 hover:text-foreground lg:inline-flex"
            title="诈骗画像"
          >
            <Users className="h-3.5 w-3.5" />
            画像
          </Link>

          <Link
            href="/settings"
            aria-label="API 设置"
            title="API 设置"
            className="inline-flex h-9 w-9 items-center justify-center rounded-control text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Settings className="h-4 w-4" />
          </Link>

          {/* 移动端汉堡按钮 */}
          <button
            onClick={() => setMobileOpen(v => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-control text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:hidden"
            aria-label="菜单"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* 移动端下拉：分组用眉标 + 条目行，当前页左侧朱砂竖线 */}
      {mobileOpen && (
        <div className="border-t border-border bg-card md:hidden">
          <div className="mx-auto max-w-6xl px-4 py-4">
            {NAV.map(group => (
              <div key={group.label} className="mb-4 last:mb-0">
                <div className="type-eyebrow mb-2">{group.label}</div>
                <div className="divide-y divide-border border-t border-border">
                  {group.items.map(item => {
                    const active = isActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex items-center gap-2 border-l-2 py-2.5 pl-3 text-sm transition-colors ${
                          active
                            ? 'border-l-accent font-medium text-foreground'
                            : 'border-l-transparent text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <span className={active ? 'text-accent' : 'text-neutral-500'}>
                          {item.icon}
                        </span>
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
              className="mt-4 flex h-11 w-full items-center justify-center gap-1.5 rounded-control bg-primary text-sm font-medium text-primary-foreground"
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
