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
      <body className="min-h-full flex flex-col bg-neutral-50 text-neutral-900">
        <AppHeader />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-border py-6 text-center text-xs text-neutral-500">
          反诈演练场 · 教育目的 · 由 AI 驱动 · 数据不离开你的浏览器
        </footer>
      </body>
    </html>
  );
}
