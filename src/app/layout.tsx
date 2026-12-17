import type { Metadata } from 'next';
import Link from 'next/link';
import "./globals.css";
import "./ui.css";
import { AppHeader } from '@/components/AppHeader';
import { buttonClass } from '@/components/ui/button';
import { ToastProvider } from '@/components/ui/toast';

export const metadata: Metadata = {
  title: '反诈演练场 · AI Anti-Scam Drill',
  description: 'AI 扮演诈骗分子，多轮对话训练你识别 10 种诈骗信号。免费、无注册、无数据收集。',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="lv flex min-h-full flex-col bg-background text-foreground">
        <ToastProvider>
          <AppHeader />
          <main className="flex-1">{children}</main>
        </ToastProvider>
        {/* 页脚：左侧版权与来源，右侧关键声明。两端分置，不做居中一行小字 */}
        <footer className="mt-auto border-t border-border">
          <div className="mx-auto flex max-w-5xl flex-col gap-2 px-5 py-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="rule-accent shrink-0" aria-hidden />
              <p className="text-xs leading-relaxed text-muted-foreground">
                反诈演练场 · 教育目的 · 话术为原创创作，案例均标注官方来源
              </p>
            </div>
            <p className="font-mono text-xs leading-relaxed tracking-wide text-muted-foreground sm:text-right">
              数据不离开你的浏览器 &nbsp;·&nbsp; 96110 反诈专线
              <span className="ml-2 inline-flex">
                <Link href="/about" className={buttonClass({ variant: 'text', size: 'md' })}>
                  项目介绍 →
                </Link>
              </span>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
