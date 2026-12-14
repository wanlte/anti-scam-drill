'use client';

import { useState, useCallback, useEffect } from 'react';
import type { DialogueRhythm } from '@/lib/psychology/types';
import { TypingIndicator } from './TypingIndicator';

interface MultiBubbleProps {
  text: string;
  rhythm: DialogueRhythm;
  onDone?: () => void;
  /**
   * 自定义每个片段的容器。传入时用于贴合调用方的气泡样式
   * （例如把每句包进自己的 <Bubble>），不传则用内置中性样式。
   */
  renderPart?: (content: React.ReactNode, key: number, isTyping: boolean) => React.ReactNode;
}

/**
 * 计算按节奏播放完整段消息所需的总时长（毫秒）。
 * 与 SplitView 的实际播放逻辑保持一致：每段先"正在输入" delay，再停留阅读时间。
 * 供调用方设置计时器使用，避免两边算出不同结果导致状态错位。
 */
export function computeRhythmDuration(rhythm: DialogueRhythm): number {
  if (!rhythm.splitIntoMultiple || rhythm.parts.length === 0) {
    const len = rhythm.parts[0]?.length ?? 0;
    return Math.max(600, len * 50);
  }
  let total = 0;
  for (let i = 0; i < rhythm.parts.length; i++) {
    const delay = rhythm.delays[i] ?? 800;
    const readTime = Math.max(600, rhythm.parts[i].length * 50);
    total += delay + readTime;
  }
  return total;
}

/**
 * 将长消息拆分为多个短句气泡，依次显示，模拟真人打字节奏。
 * 使用 rhythm.parts 和 rhythm.delays 控制每句的显示。
 * 每句之前显示 TypingIndicator，延迟结束后显示文字。
 */
export function MultiBubble({ text, rhythm, onDone, renderPart }: MultiBubbleProps) {
  // 不拆分时直接整段显示，保持和普通消息一致
  if (!rhythm.splitIntoMultiple || rhythm.parts.length === 0) {
    if (renderPart) return <>{renderPart(text, 0, false)}</>;
    return (
      <div className="px-3 py-2">
        <span>{text}</span>
      </div>
    );
  }

  return (
    <SplitView
      parts={rhythm.parts}
      delays={rhythm.delays}
      onDone={onDone}
      renderPart={renderPart}
    />
  );
}

interface SplitViewProps {
  parts: string[];
  delays: number[];
  onDone?: () => void;
  renderPart?: MultiBubbleProps['renderPart'];
}

function SplitView({ parts, delays, onDone, renderPart }: SplitViewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showingText, setShowingText] = useState(false);

  const handleTypingDone = useCallback(() => {
    setShowingText(true);
  }, []);

  const handleBubbleDone = useCallback(() => {
    if (currentIndex < parts.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setShowingText(false);
    } else {
      onDone?.();
    }
  }, [currentIndex, parts.length, onDone]);

  const currentDelay = delays[currentIndex] ?? 800;

  const wrap = (content: React.ReactNode, key: number, isTyping: boolean) => {
    if (renderPart) return renderPart(content, key, isTyping);
    return (
      <div
        key={key}
        className={
          isTyping
            ? 'px-3 py-2'
            : 'rounded-control bg-muted px-3 py-2 text-[13.5px] leading-[1.75]'
        }
      >
        {content}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-1.5">
      {/* 已显示完成的片段 */}
      {parts.slice(0, currentIndex).map((part, i) => wrap(part, i, false))}

      {/* 当前片段：先"正在输入"，再显示文字 */}
      {showingText ? (
        wrap(<TextBubble text={parts[currentIndex]} onDone={handleBubbleDone} />, currentIndex, false)
      ) : (
        wrap(
          <TypingIndicator delay={currentDelay} onDone={handleTypingDone} />,
          currentIndex,
          true,
        )
      )}
    </div>
  );
}

interface TextBubbleProps {
  text: string;
  onDone?: () => void;
}

function TextBubble({ text, onDone }: TextBubbleProps) {
  // 显示后按字数留出阅读时间，再推进到下一句
  useEffect(() => {
    const readTime = Math.max(600, text.length * 50);
    const timer = setTimeout(() => {
      onDone?.();
    }, readTime);
    return () => clearTimeout(timer);
  }, [text, onDone]);

  return <>{text}</>;
}
