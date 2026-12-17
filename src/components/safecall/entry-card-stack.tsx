'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { expandFrames, measureCard, U328_STAGE, type ExpandFrames } from '@/lib/safecall/expandFrames';

type Action = 'link' | 'guided' | 'tel';

interface EntryCard {
  id: string;
  title: string;
  sub: string;
  body: string;
  meta: string;
  cta: string;
  /** 卡片渐变背景（radial 高光 + linear 主色），详情 hero 复用同一张。 */
  bg: string;
  action: Action;
  href?: string;
}

const CARDS: readonly EntryCard[] = [
  {
    id: 'cases',
    title: '案例',
    sub: '真实案例库 · 34 条公开通报',
    body: '34 条公开通报，按诈骗信号归档。每条露出机构与日期，可核对你正在遇到的话术是不是常见套路。',
    meta: '34 条公开通报',
    cta: '看案例',
    bg: 'radial-gradient(60% 40% at 62% 28%, #63D6FF, transparent 70%), linear-gradient(150deg, #2F8FE0, #2746A8 62%, #131B45)',
    action: 'link',
    href: '/cases',
  },
  {
    id: 'guided',
    title: '六步',
    sub: '带我一步步做 · 现在先停手',
    body: '从停手到报警，一次只看一步，共 6 步。不用测、不用登录，勾选只存在你这台设备里。',
    meta: '6 步 · 约 2 分钟',
    cta: '开始六步',
    bg: 'linear-gradient(120deg, #7B61FF, #3D8BFF 55%, #1FB89A)',
    action: 'guided',
  },
  {
    id: 'hotline',
    title: '96110',
    sub: '紧急求助 · 拨打反诈专线',
    body: '正在转账或已经转钱，先停手、先拨号。打通后说清对方账号与转账时间，越早越有机会止付。',
    meta: '24 小时反诈专线',
    cta: '立即拨打',
    bg: 'radial-gradient(38% 30% at 74% 26%, #FFB3A0, transparent 70%), linear-gradient(140deg, #EF5B62, #C4263F 58%, #7C1430)',
    action: 'tel',
  },
];

/**
 * 求助页三卡入口（Lucian #328）：点卡片 → 从卡片原位 FLIP 展开为详情，
 * 读完点 CTA 执行对应操作（看案例 / 六步引导 / 拨打 96110），关闭按钮反向收回。
 * 动画状态全部留在 ref 中，不触发 re-render，避免打断正在运行的 WAAPI 动画。
 */
export function SafecallEntryStack({ onStartGuided }: { onStartGuided: () => void }) {
  const router = useRouter();

  const rootRef = useRef<HTMLDivElement | null>(null);
  const dtRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLDivElement | null>(null);
  const ttlRef = useRef<HTMLDivElement | null>(null);
  const bodyRef = useRef<HTMLParagraphElement | null>(null);
  const metaRef = useRef<HTMLSpanElement | null>(null);
  const goRef = useRef<HTMLButtonElement | null>(null);
  const xRef = useRef<HTMLButtonElement | null>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const curRef = useRef(-1);
  const busyRef = useRef(false);
  const closeRef = useRef<() => void>(() => {});

  const reduced = useCallback(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  /** 卡片相对手机壳的本地坐标，含容器被 CSS scale 时的换算（同 #328 的 k）。 */
  const rectOf = useCallback((el: HTMLElement) => {
    const root = rootRef.current!;
    const r = el.getBoundingClientRect();
    const rr = root.getBoundingClientRect();
    const k = root.offsetWidth / (rr.width || 1);
    return measureCard(
      { left: r.left, top: r.top, width: r.width, height: r.height },
      { left: rr.left, top: rr.top, width: rr.width, height: rr.height },
      k,
    );
  }, []);

  const run = useCallback(
    (f: ExpandFrames, reverse: boolean, done: () => void) => {
      const dt = dtRef.current;
      const hero = heroRef.current;
      const ttl = ttlRef.current;
      if (!dt || !hero || !ttl || reduced() || !dt.animate) {
        done();
        return;
      }
      const opts: KeyframeAnimationOptions = {
        duration: 560,
        easing: 'cubic-bezier(.3,1.05,.35,1)',
        fill: 'both',
        direction: reverse ? 'reverse' : 'normal',
      };
      // 清掉上一次动画的 fill:both 终态，让反向动画从 CSS 基础态（=反向起点）开始。
      [dt, hero, ttl].forEach(el => el.getAnimations?.().forEach(a => a.cancel()));
      dt.animate(f.dt, opts);
      hero.animate(f.hero, opts);
      ttl.animate(f.ttl, opts);
      // 用与动画等长的定时器驱动完成回调，而非依赖 onfinish：
      // 部分浏览器/内嵌 WebView 下 fill:both + reverse 的 onfinish 不稳定触发。
      window.setTimeout(done, 560);
    },
    [reduced],
  );

  const open = useCallback(
    (i: number) => {
      if (busyRef.current || curRef.current >= 0) return;
      const card = cardRefs.current[i];
      const root = rootRef.current;
      const dt = dtRef.current;
      if (!card || !root || !dt) return;

      busyRef.current = true;
      curRef.current = i;
      const p = CARDS[i];

      heroRef.current?.style.setProperty('--bg', p.bg);
      if (ttlRef.current) {
        const b = ttlRef.current.querySelector('b');
        const s = ttlRef.current.querySelector('span');
        if (b) b.textContent = p.title;
        if (s) s.textContent = p.sub;
      }
      if (bodyRef.current) bodyRef.current.textContent = p.body;
      if (metaRef.current) metaRef.current.textContent = p.meta;
      if (goRef.current) goRef.current.textContent = p.cta;
      dt.setAttribute('aria-label', `${p.title}：${p.sub}`);

      const f = expandFrames(rectOf(card), U328_STAGE);
      root.classList.add('is-open');
      card.classList.add('hide');
      run(f, false, () => {
        busyRef.current = false;
        root.classList.add('is-in');
        xRef.current?.focus({ preventScroll: true });
      });
    },
    [rectOf, run],
  );

  const close = useCallback(() => {
    if (busyRef.current || curRef.current < 0) return;
    const root = rootRef.current;
    const dt = dtRef.current;
    const hero = heroRef.current;
    const ttl = ttlRef.current;
    const i = curRef.current;
    const card = cardRefs.current[i];
    if (!root || !dt || !hero || !ttl) return;

    busyRef.current = true;
    root.classList.remove('is-in');

    const f = expandFrames(rectOf(card!), U328_STAGE);
    window.setTimeout(() => {
      run(f, true, () => {
        root.classList.remove('is-open');
        card?.classList.remove('hide');
        [dt, hero, ttl].forEach(el => {
          el.getAnimations?.().forEach(a => a.cancel());
        });
        busyRef.current = false;
        curRef.current = -1;
        card?.focus({ preventScroll: true });
      });
    }, reduced() ? 0 : 160);
  }, [rectOf, run, reduced]);

  useEffect(() => {
    closeRef.current = close;
  }, [close]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') closeRef.current();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const activate = useCallback(() => {
    const p = CARDS[curRef.current];
    if (!p) return;
    if (p.action === 'guided') onStartGuided();
    else if (p.action === 'tel') window.location.href = 'tel:96110';
    else router.push(p.href ?? '/cases');
  }, [onStartGuided, router]);

  return (
    <div className="sc328-wrap">
      <div ref={rootRef} className="ux sc328">
        <p className="sc328-k">现在需要哪一种帮助？</p>
        <div className="sc328-ls">
          {CARDS.map((p, i) => (
            <button
              key={p.id}
              ref={el => {
                cardRefs.current[i] = el;
              }}
              type="button"
              className="sc328-card"
              style={{ '--bg': p.bg } as React.CSSProperties}
              aria-label={`${p.title}：${p.sub}。点击查看详情`}
              onClick={() => open(i)}
            >
              <span className="sc328-card-im" aria-hidden />
              <span className="sc328-card-tx">
                <b>{p.title}</b>
                <span>{p.sub}</span>
              </span>
            </button>
          ))}
        </div>

        <p className="sc328-foot">先停手 · 不转账 · 不共享屏幕</p>

        <div ref={dtRef} className="sc328-dt" role="dialog" aria-modal="false">
          <div ref={heroRef} className="sc328-hero" aria-hidden />
          <div ref={ttlRef} className="sc328-ttl">
            <b />
            <span />
          </div>
          <div className="sc328-body">
            <p ref={bodyRef} />
            <div className="sc328-meta">
              <i aria-hidden />
              <i aria-hidden />
              <i aria-hidden />
              <span ref={metaRef} />
            </div>
            <button ref={goRef} type="button" className="sc328-go" onClick={activate}>
              开始
            </button>
          </div>
        </div>

        <button ref={xRef} type="button" className="sc328-x" aria-label="关闭详情" onClick={close}>
          <svg viewBox="0 0 16 16" aria-hidden>
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      </div>
    </div>
  );
}
