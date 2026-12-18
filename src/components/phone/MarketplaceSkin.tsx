'use client';

import type { PhoneMessage } from '@/lib/phone/types';
import { ChatAvatar, TypingDots, StreamingText, useAutoScroll, type ChatSkinProps } from './shared';
import { MessageBody } from './WeChatSkin';

/**
 * 二手交易平台私信界面（闲鱼/转转风格）。
 *
 * 为什么单独做一个：演唱会门票、游戏账号、二手手机这三类骗局全部发生在交易平台私信里，
 * 用户对闲鱼的信任度很高——"平台有担保"的错觉正是骗局的入口。
 * 所以这里的视觉必须带一点"官方担保"的味道（黄色顶栏、平台标识），
 * 但不能是蓝色的 B2B 企业风。
 */

const MK = {
  /** 闲鱼黄。二手平台用黄/橙，用蓝色会像银行或工单系统 */
  brand: '#ffc233',
  canvas: '#f7f7f7',
  mine: '#ffda3d',
  theirs: '#ffffff',
} as const;

export function MarketplaceSkin({ config, messages, typing, streamText = '', notice, composer }: ChatSkinProps) {
  // 空列表时用一个固定时间即可：服务端与客户端必须算出同一结果，绝不能在渲染里读 Date.now()
  const lastAt = messages.length ? messages[messages.length - 1].at : 0;
  const scroller = useAutoScroll(`${messages.length}:${typing ? 1 : 0}:${streamText.length}`);
  const meAvatar = '我';
  const themAvatar = config.avatar ?? config.title;

  const renderMsg = (msg: PhoneMessage) => {
    if (msg.payload.kind === 'system' || msg.payload.kind === 'recalled') {
      const text =
        msg.payload.kind === 'recalled' ? msg.payload.text || '对方撤回了一条消息' : msg.payload.text;
      return (
        <div key={msg.id} className="py-2 text-center">
          <span className="text-[12px] text-[#9a9a9a]">{text}</span>
        </div>
      );
    }

    const mine = msg.from === 'me';
    return (
      <div key={msg.id} className={`mb-3 flex gap-2 ${mine ? 'flex-row-reverse' : ''}`}>
        <ChatAvatar label={mine ? meAvatar : themAvatar} size={36} radius={18} />
        <div
          className="max-w-[228px] px-[11px] py-[9px]"
          style={{
            // 18px 圆角 + 圆头像：二手平台私信是偏"社交"的圆润风格，不是微信的方角
            borderRadius: mine ? '18px 4px 18px 18px' : '4px 18px 18px 18px',
            background: mine ? MK.mine : MK.theirs,
          }}
        >
          <MessageBody payload={msg.payload} />
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col" style={{ background: MK.canvas }}>
      <header
        className="relative z-10 flex h-[50px] shrink-0 items-center gap-2 px-2"
        style={{ background: MK.brand }}
      >
        <button type="button" className="flex w-7 items-center justify-start" aria-label="返回" tabIndex={-1}>
          <svg width="10" height="17" viewBox="0 0 11 18" fill="none" aria-hidden>
            <path d="M9.5 1.5L2 9l7.5 7.5" stroke="#1c1c1e" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-semibold text-[#1c1c1e]">
            {typing ? '对方正在输入…' : config.title}
          </div>
          <div className="flex items-center gap-1 text-[10px] text-[#7a5b00]">
            {/* "已实名认证"是平台信任符号，恰恰是让人放下戒心的东西 */}
            <span className="inline-block h-[6px] w-[6px] rounded-full bg-[#00a870]" />
            {config.subtitle || '已实名认证 · 支持平台担保交易'}
          </div>
        </div>
        <span className="pr-1 text-[16px] text-[#1c1c1e]">···</span>
      </header>

      {notice && <div className="relative z-10 shrink-0 px-3 pt-2">{notice}</div>}

      {/* 商品卡：真实私信顶部一定挂着"正在咨询的商品"，缺了它就不像交易场景 */}
      <div className="shrink-0 border-b border-black/5 bg-white px-3 py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="h-11 w-11 shrink-0 rounded bg-[#eceef1]" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] text-[#1c1c1e]">林俊杰 演唱会 内场 连座 2 张</div>
            <div className="mt-0.5 text-[12px] font-semibold text-[#ff4d4f]">
              ¥ 1,880 <span className="font-normal text-[#9a9a9a] line-through">¥ 2,600</span>
            </div>
          </div>
        </div>
      </div>

      <div ref={scroller} className="wb-phone-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
        <div className="mb-2 text-center text-[11px] text-[#b0b0b6]">{new Date(lastAt).toLocaleDateString('zh-CN')}</div>
        {messages.map(renderMsg)}
        {typing && (
          <div className="mb-3 flex gap-2">
            <ChatAvatar label={themAvatar} size={36} radius={18} />
            <div className="px-[13px] py-[11px]" style={{ borderRadius: '4px 18px 18px 18px', background: MK.theirs }}>
              {streamText
                ? <StreamingText text={streamText} className="text-[15px] leading-[1.42] text-[#1c1c1e]" />
                : <TypingDots />}
            </div>
          </div>
        )}
      </div>

      {composer && (
        <div className="shrink-0 border-t border-black/5 bg-white">{composer}</div>
      )}
    </div>
  );
}
