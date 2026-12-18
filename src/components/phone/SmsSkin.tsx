'use client';

import type { PhoneMessage } from '@/lib/phone/types';
import {
  TypingDots,
  StreamingText,
  formatSeparator,
  shouldShowTime,
  useAutoScroll,
  type ChatSkinProps,
} from './shared';
import { MessageBody } from './WeChatSkin';

/**
 * iOS 短信皮肤。
 *
 * 短信和微信是两套完全不同的视觉语言，混用就假了：
 * - 短信用户气泡是蓝色 #0b84ff，不是绿色（绿色是 WhatsApp/微信）
 * - 短信圆角明显更大（18px），是 iMessage 的胶囊感
 * - 短信没有头像，只有左右两侧的色块气泡
 *
 * 冒充公检法、假贷款、"机票退改签"几乎都发生在短信里，所以这个皮肤必须足够像。
 */

const SMS = {
  mine: '#0b84ff',
  theirs: '#e9e9eb',
  canvas: '#ffffff',
} as const;

function SmsBubble({ mine, children }: { mine: boolean; children: React.ReactNode }) {
  return (
    <div
      className="max-w-[258px] px-[13px] py-[8px] text-[16px] leading-[1.32]"
      style={{
        // 18px：iOS 短信的圆角尺度，跟微信的 4px 是两个世界
        borderRadius: 18,
        // 同一侧的连续气泡，靠近头像那边收角，是 iMessage 的做法
        borderBottomRightRadius: mine ? 6 : 18,
        borderBottomLeftRadius: mine ? 18 : 6,
        background: mine ? SMS.mine : SMS.theirs,
        color: mine ? '#fff' : '#1c1c1e',
      }}
    >
      {children}
    </div>
  );
}

/** 短信里的图片/链接没有微信那样的卡片腔调，只保留内容本身 */
function SmsContent({ msg }: { msg: PhoneMessage }) {
  const { payload } = msg;
  if (payload.kind === 'text') {
    return <span className="block whitespace-pre-wrap break-words">{payload.text}</span>;
  }
  if (payload.kind === 'image') {
    return (
      <span className="block w-[200px] overflow-hidden rounded-[12px]">
        <MessageBody payload={payload} />
      </span>
    );
  }
  if (payload.kind === 'link') {
    return (
      <span className="block">
        <span className="block font-medium">{payload.title}</span>
        <span className="mt-1 block text-[13px] opacity-70">{payload.desc}</span>
        <span className="mt-1 block text-[11px] opacity-45">{payload.host}</span>
      </span>
    );
  }
  // 语音/红包/转账在短信里不该出现，但契约允许，兜底渲染成文本避免空白
  return <MessageBody payload={payload} />;
}

export function SmsSkin({ config, messages, typing, streamText = '', notice, composer }: ChatSkinProps) {
  // 空列表时用一个固定时间即可：服务端与客户端必须算出同一结果，绝不能在渲染里读 Date.now()
  const lastAt = messages.length ? messages[messages.length - 1].at : 0;
  const scroller = useAutoScroll(`${messages.length}:${typing ? 1 : 0}:${streamText.length}`);

  return (
    <div className="flex min-h-0 flex-1 flex-col" style={{ background: SMS.canvas }}>
      {/* iOS 短信顶栏是白底 + 毛玻璃感，中间是联系人名，下方一行小字是号码 */}
      <header className="relative z-10 flex h-[52px] shrink-0 items-center border-b border-black/[0.08] bg-white/90 px-2 backdrop-blur">
        <button type="button" className="flex h-9 w-8 items-center justify-start text-[#0b84ff]" aria-label="返回" tabIndex={-1}>
          <svg width="11" height="18" viewBox="0 0 11 18" fill="none" aria-hidden>
            <path d="M9.5 1.5L2 9l7.5 7.5" stroke="#0b84ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="flex min-w-0 flex-1 flex-col items-center">
          <span className="max-w-[200px] truncate text-[15px] font-semibold leading-tight text-[#1c1c1e]">
            {typing ? '对方正在输入…' : config.title}
          </span>
          {!typing && config.subtitle && (
            <span className="text-[10px] leading-tight text-[#8a8a8e]">{config.subtitle}</span>
          )}
        </div>
        <span className="w-8" aria-hidden />
      </header>

      {notice && <div className="relative z-10 shrink-0 px-3 pt-2">{notice}</div>}

      <div ref={scroller} className="wb-phone-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-[10px] py-3">
        {messages.map((msg, i) => {
          const showTime = shouldShowTime(messages[i - 1], msg);
          const payload = msg.payload;

          if (payload.kind === 'system' || payload.kind === 'recalled') {
            const text = payload.text || '对方撤回了一条消息';
            return (
              <div key={msg.id} className="py-2 text-center">
                <span className="text-[12px] text-[#8a8a8e]">{text}</span>
              </div>
            );
          }

          return (
            <div key={msg.id}>
              {showTime && (
                <div className="py-2 text-center">
                  <span className="text-[11px] font-medium text-[#8a8a8e]">
                    {formatSeparator(msg.at, lastAt)}
                  </span>
                </div>
              )}
              <div className={`mb-[6px] flex ${msg.from === 'me' ? 'justify-end' : 'justify-start'}`}>
                <SmsBubble mine={msg.from === 'me'}>
                  <SmsContent msg={msg} />
                </SmsBubble>
              </div>
            </div>
          );
        })}

        {typing && (
          <div className="mb-[6px] flex justify-start">
            <SmsBubble mine={false}>
              {streamText
                ? <StreamingText text={streamText} className="text-[15px] leading-[1.42] text-[#1c1c1e]" />
                : <TypingDots color="#8a8a8e" />}
            </SmsBubble>
          </div>
        )}
      </div>

      {composer && <div className="shrink-0 border-t border-black/[0.08] bg-white">{composer}</div>}
    </div>
  );
}
