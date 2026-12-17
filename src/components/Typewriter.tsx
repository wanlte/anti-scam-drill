'use client';

import { useState, useEffect } from 'react';

// 打字机效果组件：逐字符显示文本，模拟"正在输入"。
// 用于诈骗者回复的展示，降低阅读速度、增加临场感。

interface TypewriterProps {
  text: string;
  speed?: number;       // 每字符毫秒数
  pauseAfterPunctuation?: number; // 标点后额外停顿
  onDone?: () => void;
  className?: string;
}

export function Typewriter({
  text,
  speed = 30,
  pauseAfterPunctuation = 150,
  onDone,
  className,
}: TypewriterProps) {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    // 文本变化时从头播放，是刻意的重置。
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDisplayed('');
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDone(false);
    let i = 0;
    const timer = setInterval(() => {
      if (i >= text.length) {
        clearInterval(timer);
        setDone(true);
        onDone?.();
        return;
      }
      setDisplayed(text.slice(0, i + 1));
      const ch = text[i];
      const extra = /[，。！？,!.?、；]/.test(ch) ? pauseAfterPunctuation : 0;
      i++;
      if (extra > 0) {
        // 暂停期间不 tick
        clearInterval(timer);
        setTimeout(() => {
          // 重新启动 interval（速度不变）
          const timer2 = setInterval(() => {
            if (i >= text.length) {
              clearInterval(timer2);
              setDone(true);
              onDone?.();
              return;
            }
            setDisplayed(text.slice(0, i + 1));
            const c = text[i];
            const e = /[，。！？,!.?、；]/.test(c) ? pauseAfterPunctuation : 0;
            i++;
            if (e > 0) {
              clearInterval(timer2);
              setTimeout(() => {
                // 用原始 speed 递归
              }, e);
            }
          }, speed);
        }, extra);
      }
    }, speed);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, speed, pauseAfterPunctuation]);

  return (
    <span className={className}>
      {displayed}
      {!done && <span className="ml-0.5 inline-block h-[1em] w-0.5 animate-pulse bg-[var(--moon-faint)] align-text-bottom" />}
    </span>
  );
}
