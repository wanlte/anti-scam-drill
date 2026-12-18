'use client';

import type { ReactNode } from 'react';

/**
 * 手机皮肤需要的少量关键帧动画。
 *
 * 为什么不用 Tailwind 的 animate-bounce / animate-pulse：
 * 那是"网页加载中"的语汇，弹跳幅度和节奏都太重；真实聊天里的三点输入提示
 * 是极轻微的呼吸，用它反而露馅。所以自己写三行 keyframes。
 *
 * 用 <style> 内联而不是改 globals.css：这些规则只属于手机皮肤，
 * 写进全局会让别的模块（以及并行改动的同事）承担无关风险。
 */
const CSS = `
@keyframes wb-phone-dot-bounce{
  0%,60%,100%{transform:translateY(0);opacity:.45}
  30%{transform:translateY(-2.5px);opacity:1}
}
.wb-phone-dot{animation:wb-phone-dot-bounce 1.05s infinite ease-in-out}
@keyframes wb-phone-ring{
  0%,100%{opacity:.45;transform:scale(1)}
  50%{opacity:1;transform:scale(1.35)}
}
.wb-phone-pulse{animation:wb-phone-ring 1.6s infinite ease-in-out}
@keyframes wb-typewriter-blink{
  0%,49%{opacity:1}
  50%,100%{opacity:0}
}
.wb-typewriter-caret{animation:wb-typewriter-blink 1s step-end infinite}
@media (prefers-reduced-motion: reduce){
  .wb-phone-dot,.wb-phone-pulse{animation:none;opacity:.8}
  .wb-typewriter-caret{animation:none;opacity:1}
}
/* 真机屏幕里没有滚动条。Windows 上 overflow-y-auto 会画出一条粗灰条，
   那是最破坏"这是一台手机"的一处细节，所以整屏隐藏滚动条但保留滚动能力 */
.wb-phone-scroll{scrollbar-width:none;-ms-overflow-style:none}
.wb-phone-scroll::-webkit-scrollbar{display:none;width:0;height:0}
`;

export function PhoneStyleSheet() {
  return <style dangerouslySetInnerHTML={{ __html: CSS }} />;
}

/** 把 children 包进统一风格容器；目前只是挂动画表，留着方便以后加主题作用域 */
export function PhoneStyleProvider({ children }: { children: ReactNode }) {
  return (
    <>
      <PhoneStyleSheet />
      {children}
    </>
  );
}
