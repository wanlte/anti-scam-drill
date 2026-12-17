'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

const THUMB = 52;
const PAD = 4;
const DONE_W = 172;

export interface SlideToActionProps {
  target: string;
  hintLabel: string;
  doneLabel: string;
  ariaLabel: string;
  liveLabel: string;
  note: string;
}

/** 滑动解锁条：从左滑到右 → 进入指定路由。
 *  照搬 Lucian #462 的视觉与交互：暖白轨道 + 紫色渐变滑块 + 物理弹簧 + 键盘 + reduced-motion。 */
export function SlideToAction({
  target, hintLabel, doneLabel, ariaLabel, liveLabel, note,
}: SlideToActionProps) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLParagraphElement>(null);

  const MAX = useRef(240);
  const x = useRef(0);
  const v = useRef(0);
  const dest = useRef(0);
  const raf = useRef(0);
  const drag = useRef<{ x0: number; base: number; k: number; lx: number; lt: number; vel: number } | null>(null);
  const done = useRef(false);
  const navigating = useRef(false);
  const tNav = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const paint = useCallback((xr: number) => {
    const root = rootRef.current;
    const thumb = thumbRef.current;
    if (!root || !thumb) return;
    const px = Math.max(0, Math.min(MAX.current, xr));
    const p = px / MAX.current;
    const q = Math.min(0.16, Math.max(0, -xr) / 36);
    root.style.setProperty('--hd-x', `${px.toFixed(2)}px`);
    root.style.setProperty('--hd-p', p.toFixed(3));
    thumb.style.setProperty('--hd-qx', (1 - q).toFixed(3));
    thumb.style.setProperty('--hd-qy', (1 + q * 0.5).toFixed(3));
    thumb.setAttribute('aria-valuenow', String(Math.round(p * 100)));
  }, []);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    rootRef.current?.classList.remove('is-running');
    rootRef.current?.classList.add('is-done');
    const endX = DONE_W - THUMB - PAD * 2;
    x.current = endX;
    paint(endX);
    thumbRef.current?.setAttribute('aria-valuetext', '已完成，正在跳转');
    if (liveRef.current) liveRef.current.textContent = `正在进入${liveLabel}`;
    if (navigating.current) return;
    navigating.current = true;
    tNav.current = setTimeout(() => router.push(target), 760);
  }, [paint, router, target, liveLabel]);

  const onRest = useCallback(() => {
    if (dest.current >= MAX.current && !done.current && !drag.current) finish();
  }, [finish]);

  // 用 ref 间接持有循环函数，避免 useCallback 自引用（React 19 hooks 规则）
  const loop = useRef<() => void>(() => {});

  const frame = useCallback(() => {
    raf.current = 0;
    if (!rootRef.current?.isConnected) return;
    for (let i = 0; i < 4; i++) {
      const a = 260 * (dest.current - x.current) - 15 * v.current;
      v.current += a / 240;
      x.current += v.current / 240;
    }
    paint(x.current);
    if (dest.current >= MAX.current && !drag.current && !done.current && x.current >= MAX.current - 0.5) {
      finish();
      return;
    }
    if (Math.abs(dest.current - x.current) < 0.05 && Math.abs(v.current) < 0.05) {
      x.current = dest.current;
      v.current = 0;
      paint(x.current);
      onRest();
      return;
    }
    raf.current = requestAnimationFrame(() => loop.current());
  }, [finish, onRest, paint]);

  useEffect(() => {
    loop.current = frame;
  }, [frame]);

  const rm = useRef(false);
  const go = useCallback((t: number) => {
    dest.current = t;
    if (rm.current) {
      x.current = t;
      v.current = 0;
      paint(x.current);
      onRest();
      return;
    }
    if (!raf.current) raf.current = requestAnimationFrame(() => loop.current());
  }, [onRest, paint]);

  // 提前预取目标路由，降低「跳过去没画面、要刷新才出现」的概率
  useEffect(() => {
    try {
      router.prefetch(target);
    } catch {
      /* 预取失败不影响跳转，忽略 */
    }
  }, [router, target]);

  useEffect(() => {
    rm.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const measure = () => {
      const track = trackRef.current;
      if (!track) return;
      MAX.current = Math.max(120, track.clientWidth - THUMB - PAD * 2);
      if (!done.current) paint(x.current);
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (trackRef.current && ro) ro.observe(trackRef.current);
    paint(0);
    return () => {
      ro?.disconnect();
      cancelAnimationFrame(raf.current);
      clearTimeout(tNav.current);
    };
  }, [paint]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || done.current) return;
    const root = rootRef.current;
    if (!root) return;
    const r = root.getBoundingClientRect();
    drag.current = {
      x0: e.clientX,
      base: x.current,
      k: root.offsetWidth / (r.width || 1),
      lx: e.clientX,
      lt: performance.now(),
      vel: 0,
    };
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    v.current = 0;
    thumbRef.current?.classList.add('is-drag');
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const now = performance.now();
    const dt = Math.max(1, now - d.lt);
    d.vel = d.vel * 0.6 + ((e.clientX - d.lx) * d.k / dt) * 0.4;
    d.lx = e.clientX;
    d.lt = now;
    const raw = d.base + (e.clientX - d.x0) * d.k;
    const next = raw < 0 ? raw * 0.25 : raw > MAX.current ? MAX.current + (raw - MAX.current) * 0.15 : raw;
    x.current = next;
    paint(next);
    if (raw >= MAX.current) {
      drag.current = null;
      thumbRef.current?.classList.remove('is-drag');
      dest.current = next;
      go(MAX.current);
    }
  };

  const onPointerUp = () => {
    if (!drag.current) return;
    drag.current = null;
    thumbRef.current?.classList.remove('is-drag');
    // 必须把滑块拖到轨道尽头才跳转；未到底一律回弹。
    // 不再用「90% + 惯性甩动」提前触发，否则轻甩一下就会误跳。
    if (x.current >= MAX.current - 1) go(MAX.current);
    else go(0);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (done.current) return;
    const step = MAX.current / 4;
    const k = e.key;
    if (k === 'Enter' || k === ' ' || k === 'End') {
      e.preventDefault();
      go(MAX.current);
    } else if (k === 'ArrowRight' || k === 'ArrowUp') {
      e.preventDefault();
      go(Math.min(MAX.current, dest.current + step));
    } else if (k === 'ArrowLeft' || k === 'ArrowDown' || k === 'Home') {
      e.preventDefault();
      go(k === 'Home' ? 0 : Math.max(0, dest.current - step));
    }
  };

  return (
    <div className="hd-slide" ref={rootRef}>
      <div className="hd-slide-track" ref={trackRef}>
        <i className="hd-slide-fill" aria-hidden />
        <span className="hd-slide-label hd-slide-label--hint" aria-hidden>{hintLabel}</span>
        <span className="hd-slide-label hd-slide-label--ok" aria-hidden>{doneLabel}</span>
        <div
          ref={thumbRef}
          className="hd-slide-thumb"
          role="slider"
          tabIndex={0}
          aria-label={ariaLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
        >
          <svg className="hd-slide-arrow" viewBox="0 0 24 24" aria-hidden>
            <path d="m9 6 6 6-6 6" />
            <path d="m4 7 5 5-5 5" transform="translate(-1 0)" />
          </svg>
          <svg className="hd-slide-check" viewBox="0 0 24 24" aria-hidden>
            <path d="m5.5 12.5 4.5 4.5 8.5-9.5" />
          </svg>
        </div>
      </div>
      <p className="hd-slide-note">{note}</p>
      <p className="hd-slide-live" role="status" ref={liveRef} />
    </div>
  );
}
