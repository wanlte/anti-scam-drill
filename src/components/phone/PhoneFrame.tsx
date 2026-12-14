'use client';

import type { ReactNode } from 'react';

/**
 * iPhone 外壳。
 *
 * 这不是装饰，是心理暗示：手机边框一出现，用户脑子里的预期就从
 * "我在用一个训练网站"切换成"我手机里正在发生一件坏事"。
 * 预期一换，紧张感才成立，训练才测得到真实反应。
 *
 * 因此边框只能是中性深色。任何蓝色调都会把观感拉回"我们的产品 UI"，
 * 前功尽弃。这里刻意不用 var(--primary)，也不用 var(--border)——
 * 那套 SaaS 语义色正是这次要逃离的东西。
 */

interface PhoneFrameProps {
  children: ReactNode;
  /** 状态栏文案左侧的运营商，默认"中国移动" */
  carrier?: string;
  hideStatusBar?: boolean;
  /**
   * 状态栏底色。必须由介质决定——微信是 #ededed、短信是白、来电是深色。
   * 如果这里写死成黑色，微信顶栏上方就会横一条黑边，一眼假。
   */
  statusBarBg?: string;
  /** 状态栏与 Home Indicator 的明暗，跟随介质底色 */
  tone?: 'light' | 'dark';
  /** 屏幕内容区底色（滚动区之外的兜底色） */
  screenBg?: string;
  /** 桌面端最大宽度，默认 390（iPhone 逻辑宽度） */
  maxWidth?: number;
  className?: string;
}

/** 写死 9:41 —— Apple 发布会标准时间，用户潜意识里认得这个数字 */
const STATUS_TIME = '9:41';

function SignalBars() {
  return (
    <svg width="17" height="11" viewBox="0 0 17 11" fill="none" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={i * 4.3} y={8 - i * 2.4} width="3" height={3 + i * 2.4} rx="1" fill="currentColor" />
      ))}
    </svg>
  );
}

function WifiIcon() {
  return (
    <svg width="15" height="11" viewBox="0 0 15 11" fill="none" aria-hidden>
      <path d="M7.5 10.2l2.1-2.6a3.4 3.4 0 00-4.2 0z" fill="currentColor" />
      <path d="M3.2 5.5a7 7 0 018.6 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M0.9 2.6a11 11 0 0113.2 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.95" />
    </svg>
  );
}

function BatteryIcon() {
  return (
    <svg width="25" height="12" viewBox="0 0 25 12" fill="none" aria-hidden>
      <rect x="0.5" y="0.75" width="21" height="10.5" rx="3" stroke="currentColor" strokeOpacity="0.38" />
      <rect x="2" y="2.25" width="16" height="7.5" rx="2" fill="currentColor" />
      <path d="M23 4.2v3.6a2 2 0 000-3.6z" fill="currentColor" fillOpacity="0.45" />
    </svg>
  );
}

export function PhoneFrame({
  children,
  carrier = '中国移动',
  hideStatusBar = false,
  statusBarBg = '#ffffff',
  tone = 'light',
  screenBg = '#ffffff',
  maxWidth = 390,
  className = '',
}: PhoneFrameProps) {
  const statusText = tone === 'dark' ? 'text-white' : 'text-black';
  const indicatorBg = tone === 'dark' ? 'bg-white/40' : 'bg-black/25';

  return (
    <div className={`relative mx-auto w-full ${className}`} style={{ maxWidth }}>
      {/* 外壳：外圈 #1a1a1c 铝合金 + 内圈 #000 屏幕外沿。
          两层深色叠加才像真机；单层深灰会像 PPT 里画的一个圆角矩形 */}
      <div
        className="relative h-full overflow-hidden bg-[#1a1a1c] p-[10px] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.55),0_2px_8px_rgba(0,0,0,0.3)]"
        style={{ borderRadius: 52 }}
      >
        {/* 侧键：缺了它就只是个边框，不像手机 */}
        <span className="pointer-events-none absolute -left-[3px] top-[120px] h-[26px] w-[3px] rounded-l bg-[#2c2c2e]" aria-hidden />
        <span className="pointer-events-none absolute -left-[3px] top-[164px] h-[46px] w-[3px] rounded-l bg-[#2c2c2e]" aria-hidden />
        <span className="pointer-events-none absolute -left-[3px] top-[218px] h-[46px] w-[3px] rounded-l bg-[#2c2c2e]" aria-hidden />
        <span className="pointer-events-none absolute -right-[3px] top-[176px] h-[68px] w-[3px] rounded-r bg-[#2c2c2e]" aria-hidden />

        <div
          className="relative flex h-full flex-col overflow-hidden bg-black"
          style={{ borderRadius: 42 }}
        >
          {/* 状态栏：时间与图标分列灵动岛两侧，否则岛一压就穿帮 */}
          <div
            className={`relative z-20 flex shrink-0 items-center justify-between px-[26px] pb-[4px] pt-[10px] ${statusText}`}
            style={{ background: statusBarBg, display: hideStatusBar ? 'none' : undefined }}
          >
            <div className="flex items-center gap-1.5">
              <span className="text-[13px] font-semibold tracking-tight tabular-nums">{STATUS_TIME}</span>
              {carrier && <span className="text-[10px] font-medium opacity-70">{carrier}</span>}
            </div>
            <div className="flex items-center gap-[5px]">
              <SignalBars />
              <WifiIcon />
              <BatteryIcon />
            </div>
          </div>

          {/* 灵动岛：比刘海更"新款"，是当代 iPhone 最强的识别符号 */}
          {!hideStatusBar && (
            <div className="pointer-events-none absolute left-1/2 top-[9px] z-30 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black">
              <span className="absolute right-[10px] top-1/2 h-[7px] w-[7px] -translate-y-1/2 rounded-full bg-[#0e1420]" />
            </div>
          )}

          {/* 屏幕内容。min-h-0 让内部列表能正确滚动而不是把手机撑高 */}
          <div className="relative flex min-h-0 flex-1 flex-col" style={{ background: screenBg }}>
            {children}
          </div>

          {/* Home Indicator：一条就够，多了反而假 */}
          <div className="flex shrink-0 justify-center pb-[7px] pt-[6px]" style={{ background: screenBg }}>
            <span className={`h-[4.5px] w-[134px] rounded-full ${indicatorBg}`} />
          </div>
        </div>
      </div>
    </div>
  );
}
