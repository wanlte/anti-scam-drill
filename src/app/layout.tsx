import type { Metadata } from 'next';
import Link from 'next/link';
import { Geist, Geist_Mono } from 'next/font/google';
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: '反诈演练场 · AI Anti-Scam Drill',
  description: 'AI 扮演诈骗分子，多轮对话训练你识别 10 种诈骗信号。免费、无注册、无数据收集。',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-neutral-50 text-neutral-900">
        <header className="sticky top-0 z-20 border-b border-border bg-card/80 backdrop-blur">
          <div className="mx-auto max-w-4xl px-4 py-3 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <span className="inline-block h-6 w-6 rounded bg-primary text-primary-foreground text-xs flex items-center justify-center">防</span>
              反诈演练场
            </Link>
            <nav className="flex items-center gap-4 text-sm text-neutral-600">
              <Link href="/" className="hover:text-primary">首页</Link>
              <Link href="/personas" className="hover:text-primary">画像</Link>
              <Link href="/cases" className="hover:text-primary">真实案例</Link>
              <Link href="/scenarios" className="hover:text-primary">场景</Link>
              <Link href="/about" className="hover:text-primary">关于</Link>
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-border py-6 text-center text-xs text-neutral-500">
          反诈演练场 · 教育目的 · 由 AI 驱动 · 数据不离开你的浏览器
        </footer>
      </body>
    </html>
  );
}
