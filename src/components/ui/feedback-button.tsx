'use client';

// 改写自 lucian #006 涟漪 + #438 loading→success (MIT)；真实 Promise 驱动，不演假计时。
// 只用于「提交/保存/签署/确认」类动作；危险拨号/普通导航不用。

import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { Button, type ButtonSize, type ButtonTone, type ButtonVariant } from './button';

export interface FeedbackButtonProps {
  onAction: () => Promise<void>;
  children: ReactNode;
  successText?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  tone?: ButtonTone;
  icon?: ReactNode;
  square?: boolean;
  disabled?: boolean;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
}

export function FeedbackButton({
  onAction,
  children,
  successText = '已完成',
  variant = 'primary',
  size = 'md',
  tone = 'default',
  icon,
  square,
  disabled,
  className,
  ref,
}: FeedbackButtonProps) {
  const [state, setState] = useState<'idle' | 'pending' | 'success'>('idle');
  const innerRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
    },
    [],
  );

  const setRefs = (node: HTMLButtonElement | null) => {
    innerRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref && typeof ref === 'object') {
      (ref as { current: HTMLButtonElement | null }).current = node;
    }
  };

  const addRipple = (el: HTMLButtonElement, e: React.MouseEvent<HTMLButtonElement>) => {
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const radius = Math.hypot(r.width, r.height);
    const span = document.createElement('span');
    span.className = 'press-ripple';
    span.style.setProperty('--rx', `${x}px`);
    span.style.setProperty('--ry', `${y}px`);
    span.style.setProperty('--rr', `${radius}px`);
    span.setAttribute('aria-hidden', 'true');
    el.appendChild(span);
    window.setTimeout(() => span.remove(), 220);
  };

  const click = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (state !== 'idle' || disabled) return;
    addRipple(e.currentTarget, e);
    setState('pending');
    try {
      await onAction();
      setState('success');
      timer.current = window.setTimeout(() => setState('idle'), 1400);
    } catch {
      setState('idle');
    }
  };

  return (
    <Button
      ref={setRefs}
      variant={variant}
      size={size}
      tone={tone}
      icon={icon}
      square={square}
      className={className}
      onClick={click}
      loading={state === 'pending'}
      disabled={disabled || state === 'pending'}
      data-state={state}
    >
      <span aria-live="polite">{state === 'success' ? successText : children}</span>
      {state === 'success' && <span className="success-ring" aria-hidden />}
    </Button>
  );
}
