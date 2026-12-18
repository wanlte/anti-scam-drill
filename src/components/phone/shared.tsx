'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import type { ChannelConfig, PhoneMessage } from '@/lib/phone/types';

/** 所有介质 Skin 的公共入参。PhoneChat 负责按 kind 分发，Skin 只负责画。 */
export interface ChatSkinProps {
  config: ChannelConfig;
  messages: PhoneMessage[];
  /** 顶栏切到"对方正在输入…"，同时消息区显示三点 */
  typing?: boolean;
  /** 逐字打字机当前已显示的文字。非空时替换三点气泡，逐字吐出并带光标 */
  streamText?: string;
  /** 阶段提示条，插在顶栏下方（原来是页面顶部的 StageTransitionNotice） */
  notice?: ReactNode;
  /** 底部输入区，来电等介质不需要 */
  composer?: ReactNode;
}

/**
 * 新消息自动滚到底。
 *
 * 用 signal（消息条数 + 输入态）驱动，而不是监听 DOM 变化：
 * 真实聊天里视线永远钉在最新一条，滚动条自己往下滑这件事本身就是真实感的一部分。
 */
export function useAutoScroll(signal: string | number) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // jsdom / 无布局环境下 scrollHeight 为 0，赋值无害
    el.scrollTop = el.scrollHeight;
  }, [signal]);

  return ref;
}

/** 微信/短信都只显示"时:分"，不显示秒——没人会在聊天里看秒 */
export function formatClock(at: number) {
  const d = new Date(at);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * 时间分隔符文案。
 *
 * 刻意用"会话里最后一条消息的时间"作为"现在"，而不是 Date.now()：
 * 1) 演练是脚本化的，时间线由数据决定，不该被真实时钟干扰；
 * 2) 服务端与客户端渲染结果必须一致，否则会 hydration mismatch。
 */
export function formatSeparator(at: number, now: number) {
  const d = new Date(at);
  // now<=0 表示调用方没有可靠的时间基准（空列表 / SSR），退化成只显示时分，
  // 这样既不会算出"1970年"这种荒唐文案，也保证服务端与客户端结果一致
  if (!now) return formatClock(at);
  const n = new Date(now);
  const hm = formatClock(at);
  const sameDay =
    d.getFullYear() === n.getFullYear() &&
    d.getMonth() === n.getMonth() &&
    d.getDate() === n.getDate();
  if (sameDay) return hm;

  const dayDiff = Math.round(
    (new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime() -
      new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) /
      86_400_000,
  );
  if (dayDiff === 1) return `昨天 ${hm}`;
  if (dayDiff === 2) return `前天 ${hm}`;
  return `${d.getMonth() + 1}月${d.getDate()}日 ${hm}`;
}

/** 间隔超过 5 分钟或跨天就重新插一条时间分隔符，与微信/iOS 的实际行为一致 */
export function shouldShowTime(prev: PhoneMessage | undefined, cur: PhoneMessage) {
  if (!prev) return true;
  if (cur.at - prev.at > 5 * 60 * 1000) return true;
  const a = new Date(prev.at);
  const b = new Date(cur.at);
  return a.getDate() !== b.getDate() || a.getMonth() !== b.getMonth();
}

/** 头像底色池。固定色板 + 按名字哈希，保证同一个人每次渲染颜色一致 */
const AVATAR_COLORS = ['#7c9cbf', '#8fbc8f', '#c9a227', '#a98bc4', '#d0885f', '#6fa8a0'];

export function avatarColor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) % 997;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

/**
 * 聊天头像。40x40 圆角 4px——微信不用圆形头像，圆形是 Telegram/网页客服的特征，
 * 这个细节错了整体就"不像微信"。
 */
export function ChatAvatar({
  label,
  size = 40,
  radius = 4,
  className = '',
}: {
  label?: string;
  size?: number;
  radius?: number;
  className?: string;
}) {
  const text = (label ?? '?').trim();
  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden font-medium text-white select-none ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: avatarColor(text),
        fontSize: Math.round(size * 0.42),
      }}
      aria-hidden
    >
      {text.slice(0, 1)}
    </div>
  );
}

/** 居中的灰字系统提示（加好友、撤回、时间）。三家 Style 共用 */
export function SystemLine({ children, tone = 'wechat' }: { children: ReactNode; tone?: 'wechat' | 'sms' }) {
  return (
    <div className="flex w-full justify-center py-1">
      <span
        className={`text-center text-[12px] leading-snug ${tone === 'sms' ? 'text-[#8a8a8e]' : 'text-[#999]'}`}
      >
        {children}
      </span>
    </div>
  );
}

/** 三点"正在输入"，只在 iPhone 上叫得出名字的那种小动画 */
export function TypingDots({ className = '', color = '#8f8f8f' }: { className?: string; color?: string }) {
  return (
    <span className={`inline-flex items-center gap-[3px] ${className}`} aria-label="对方正在输入">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="wb-phone-dot h-[5px] w-[5px] rounded-full"
          style={{ background: color, animationDelay: `${i * 160}ms` }}
        />
      ))}
    </span>
  );
}

/**
 * 逐字打字机的文字内容：已吐出的文字 + 一个闪烁光标。
 * 四个皮肤在 streamText 非空时都用它替换 TypingDots，保证"对方正在输入→逐字吐字"的观感一致。
 */
export function StreamingText({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  return (
    <span className={`block whitespace-pre-wrap break-words ${className}`} aria-live="polite">
      {text}
      <span className="wb-typewriter-caret ml-[1px] inline-block h-[1em] w-[2px] translate-y-[2px] bg-current align-baseline" />
    </span>
  );
}
