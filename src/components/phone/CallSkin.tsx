'use client';

import type { ReactNode } from 'react';
import { avatarColor } from './shared';

/**
 * 来电全屏界面。
 *
 * 这个皮肤存在的理由最直接：冒充公检法、冒充客服的骗局，第一接触点从来不是文字，
 * 而是一个打进来的电话。用户接起电话那一刻的紧张，是聊天框永远给不出来的——
 * 聊天可以慢慢想，电话必须当场回答，压力完全不同。
 *
 * 配色只用深灰 #1c1c1e 到 #000 的渐变。真实来电界面靠模糊的头像照片当背景，
 * 我们没有照片，所以用对方头像色的深色模糊块代替，既有人味又不会有素材感。
 */

interface CallSkinProps {
  title: string;
  subtitle?: string;
  avatar?: string;
  callState?: 'ringing' | 'connected' | 'ended';
  /** 通话时长文案，例如 "00:47"；connected 时必须给 */
  duration?: string;
  /** 接听/挂断按钮区。由上层决定行为（接听=继续剧本，挂断=退出） */
  callActions?: ReactNode;
  notice?: ReactNode;
}

export function CallSkin({
  title,
  subtitle,
  avatar,
  callState = 'ringing',
  duration,
  callActions,
  notice,
}: CallSkinProps) {
  const label = avatar ?? title;
  const tint = avatarColor(label);
  const statusText =
    callState === 'ringing'
      ? '来电'
      : callState === 'connected'
        ? duration || '00:00'
        : '通话结束';

  return (
    <div
      className="relative flex min-h-0 flex-1 flex-col overflow-hidden"
      style={{ background: 'linear-gradient(180deg,#2a2a2e 0%,#1c1c1e 42%,#0d0d0f 100%)' }}
    >
      {/* 顶部一圈光晕，模拟真实来电里的人像背景虚焦。用头像色而不是蓝，保持中性 */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 h-[300px] w-[300px] -translate-x-1/2 rounded-full opacity-25 blur-3xl"
        style={{ background: tint }}
      />

      {notice && <div className="relative z-10 shrink-0 px-4 pt-2">{notice}</div>}

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-4">
        <div
          className="flex h-[104px] w-[104px] items-center justify-center rounded-full text-[42px] font-medium text-white shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
          style={{ background: `linear-gradient(160deg,${tint} 0%,${tint}cc 100%)` }}
          aria-hidden
        >
          {label.slice(0, 1)}
        </div>

        <div className="mt-5 max-w-[280px] truncate text-[25px] font-medium tracking-tight text-white">
          {title}
        </div>
        {/* 号码/归属地一行灰字。真实来电界面这里写的是"中国大陆"或号码 */}
        {subtitle && <div className="mt-1 text-[14px] text-white/50">{subtitle}</div>}

        <div className="mt-3 flex items-center gap-1.5">
          {/* 响铃时呼吸动效，通话中变成静态计时——一个细节区分两种状态 */}
          {callState === 'ringing' && (
            <span className="wb-phone-pulse h-[6px] w-[6px] rounded-full bg-white/60" aria-hidden />
          )}
          <span className="text-[13px] tracking-[0.02em] text-white/60 tabular-nums">{statusText}</span>
        </div>
      </div>

      {/* 底部按钮区：挂断红、接听绿。红绿是系统级约定，不能改色 */}
      <div className="relative z-10 flex shrink-0 items-end justify-around px-10 pb-8">
        {callActions}
      </div>
    </div>
  );
}

type CallVariant = 'accept' | 'decline' | 'mute' | 'speaker';

/** 听筒形状。接听用正立、挂断用倒立——这是 iOS 唯一区分两个按钮的方式，颜色之外还多一层形状记忆 */
function Handset({ flipped = false }: { flipped?: boolean }) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      style={{ transform: flipped ? 'rotate(135deg)' : 'rotate(-45deg)' }}
    >
      <path
        d="M7.2 3.4a1.8 1.8 0 012.4.7l1.5 2.6a1.8 1.8 0 01-.5 2.3l-1 .8a9.8 9.8 0 004.6 4.6l.8-1a1.8 1.8 0 012.3-.5l2.6 1.5a1.8 1.8 0 01.7 2.4l-1 1.8a2.6 2.6 0 01-2.6 1.3C11.2 18.9 5.1 12.8 4.1 5.9A2.6 2.6 0 015.4 3.3z"
        fill="#fff"
      />
    </svg>
  );
}

/** 单个圆形通话按钮。标签放在圆下方，跟 iOS 一致 */
export function CallButton({
  label,
  variant,
  onClick,
  disabled,
}: {
  label: string;
  variant: CallVariant;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const styles: Record<CallVariant, { bg: string; icon: ReactNode }> = {
    accept: { bg: '#34c759', icon: <Handset /> },
    decline: { bg: '#ff3b30', icon: <Handset flipped /> },
    mute: {
      bg: 'rgba(255,255,255,0.18)',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
          <rect x="9" y="3" width="6" height="11" rx="3" stroke="#fff" strokeWidth="1.7" />
          <path d="M6 11a6 6 0 0012 0M12 17v4" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      ),
    },
    speaker: {
      bg: 'rgba(255,255,255,0.18)',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" stroke="#fff" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      ),
    },
  };

  const s = styles[variant];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex flex-col items-center gap-2 disabled:opacity-50"
    >
      <span
        className="flex h-[68px] w-[68px] items-center justify-center rounded-full active:scale-95"
        style={{ background: s.bg, transition: 'transform 120ms ease' }}
      >
        {s.icon}
      </span>
      <span className="text-[12px] text-white/70">{label}</span>
    </button>
  );
}
