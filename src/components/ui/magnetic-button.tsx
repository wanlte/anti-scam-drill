'use client';

// 改写自 lucian #002 (MIT)：仅保留外框/文字/图标层级位移，删渐变 blob/箭头飞出/投影。
// 危险按钮（拨 96110/清除数据）禁用磁吸。

import { useEffect, useRef, type ReactNode } from 'react';

export interface MagneticButtonProps {
  children: ReactNode;
  disabled?: boolean;
  className?: string;
}

export function MagneticButton({ children, disabled = false, className }: MagneticButtonProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || disabled) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const p = Math.max(0, 1 - Math.hypot(dx, dy) / 200);
        el.style.setProperty('--mx', `${Math.max(-3, Math.min(3, dx * 0.08 * p)).toFixed(1)}px`);
        el.style.setProperty('--my', `${Math.max(-2, Math.min(2, dy * 0.18 * p)).toFixed(1)}px`);
      });
    };
    const reset = () => {
      cancelAnimationFrame(raf);
      el.style.setProperty('--mx', '0px');
      el.style.setProperty('--my', '0px');
    };
    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', reset);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', reset);
      reset();
    };
  }, [disabled]);

  return (
    <span ref={ref} className={`magnetic ${className ?? ''}`} data-disabled={disabled}>
      {children}
    </span>
  );
}
