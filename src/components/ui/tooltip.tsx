'use client';

import {
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

// 移植自 lucian #437 (MIT)，简化去掉工具栏/快捷键，保留延时、焦点、Esc、气泡定位。

export interface TooltipProps {
  content: ReactNode;
  children: ReactElement<Record<string, unknown>>;
  side?: 'top' | 'bottom';
  delay?: number;
  disabled?: boolean;
}

export function Tooltip({ content, children, side = 'top', delay = 300, disabled = false }: TooltipProps) {
  const id = useId();
  const [pos, setPos] = useState<{ x: number; y: number; side: 'top' | 'bottom' } | null>(null);
  const showTimer = useRef<number | undefined>(undefined);
  const hideTimer = useRef<number | undefined>(undefined);

  const clearTimers = () => {
    window.clearTimeout(showTimer.current);
    window.clearTimeout(hideTimer.current);
  };

  useEffect(() => clearTimers, []);

  const show = (el: HTMLElement) => {
    if (disabled) return;
    const r = el.getBoundingClientRect();
    const below = side === 'bottom' || r.top < 64;
    setPos({
      x: Math.min(Math.max(r.left + r.width / 2, 56), window.innerWidth - 56),
      y: below ? r.bottom + 8 : r.top - 8,
      side: below ? 'bottom' : 'top',
    });
  };

  const scheduleShow = (el: HTMLElement) => {
    window.clearTimeout(showTimer.current);
    window.clearTimeout(hideTimer.current);
    showTimer.current = window.setTimeout(() => show(el), delay);
  };

  const scheduleHide = () => {
    window.clearTimeout(showTimer.current);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setPos(null), 100);
  };

  if (!isValidElement(children)) return children;

  const childProps = children.props as Record<string, unknown>;
  const trigger = cloneElement(children, {
    'aria-describedby': pos ? id : (childProps['aria-describedby'] as string | undefined),
  } as Record<string, unknown>);

  return (
    <>
      <span
        className="contents"
        onPointerEnter={(e: React.PointerEvent) => {
          if (e.pointerType === 'touch') return;
          scheduleShow(e.target as HTMLElement);
        }}
        onPointerLeave={scheduleHide}
        onFocus={(e: React.FocusEvent) => {
          clearTimers();
          show(e.target as HTMLElement);
        }}
        onBlur={() => setPos(null)}
        onKeyDown={(e: React.KeyboardEvent) => {
          if (e.key === 'Escape') setPos(null);
        }}
      >
        {trigger}
      </span>
      {pos &&
        typeof document !== 'undefined' &&
        createPortal(
          <span
            id={id}
            role="tooltip"
            className="tooltip-bubble"
            data-side={pos.side}
            style={{
              left: pos.x,
              top: pos.y,
              transform: pos.side === 'top' ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
            }}
          >
            {content}
          </span>,
          document.body,
        )}
    </>
  );
}
