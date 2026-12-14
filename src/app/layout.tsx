import type { Metadata } from 'next';
import "./globals.css";
import { AppHeader } from '@/components/AppHeader';

export const metadata: Metadata = {
  title: '反诈演练场 · AI Anti-Scam Drill',
  description: 'AI 扮演诈骗分子，多轮对话训练你识别 10 种诈骗信号。免费、无注册、无数据收集。',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <AppHeader />
        <main className="flex-1">{children}</main>
        {/* 页脚：左侧版权与来源，右侧关键声明。两端分置，不做居中一行小字 */}
        <footer className="mt-auto border-t border-border">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="rule-accent shrink-0" aria-hidden />
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                反诈演练场 · 教育目的 · 话术为原创创作，案例均标注官方来源
              </p>
            </div>
            <p className="font-mono text-[11px] leading-relaxed tracking-wide text-muted-foreground sm:text-right">
              数据不离开你的浏览器 &nbsp;·&nbsp; 96110 反诈专线
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
