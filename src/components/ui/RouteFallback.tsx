'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import './route-fallback.css';

/** 加载兜底卡片：跳转后先显示 #090「插头正在连接」动画，超过 2s 还没出来就提示刷新。
 *  视觉参照 Lucian UX/UI Prompt #090（MIT, seokwoooo），文字与配色适配本项目暖白体系。
 *  - mode='loading'（app/loading.tsx）：connecting（0–2s 连接动画）→ slow（提示刷新）。
 *  - mode='error'（app/error.tsx）：直接失败态，主按钮刷新，详情里给不刷新的重试。 */
export function RouteFallback({ mode, reset }: { mode: 'loading' | 'error'; reset?: () => void }) {
  const SLOW_MS = 2000;
  const pathname = usePathname();
  const [elapsed, setElapsed] = useState(0);
  const [slow, setSlow] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (mode === 'error') return;
    const t0 = performance.now();
    const id = window.setInterval(() => {
      const ms = performance.now() - t0;
      setElapsed(Math.floor(ms / 1000));
      if (ms >= SLOW_MS) setSlow(true);
    }, 200);
    return () => window.clearInterval(id);
  }, [mode, SLOW_MS]);

  const state = mode === 'error' ? 'error' : slow ? 'slow' : 'connecting';
  const badge = state === 'error' ? '没能打开' : state === 'slow' ? '连接超时' : '连接中';
  const badgeColor =
    state === 'connecting' ? 'var(--ux-warn)' : 'var(--ux-danger)';
  const title =
    state === 'error'
      ? '这一页没能打开'
      : state === 'slow'
        ? '场景还没连上'
        : '正在接入演练场景';
  const subtitle =
    state === 'error'
      ? '页面暂时没响应，刷新一下通常就好了。'
      : state === 'slow'
        ? '超过 2 秒还没显示，刷新一下试试。'
        : '正在连接演练引擎，稍等一下…';
  const status =
    state === 'error' ? '连接失败' : state === 'slow' ? `已等待 ${elapsed} 秒` : '正在连接…';
  const btnLabel =
    state === 'error' ? '刷新页面重试' : state === 'slow' ? '刷新页面' : '正在连接…';

  const refresh = useCallback(() => {
    try {
      window.location.reload();
    } catch {
      /* noop */
    }
  }, []);

  const detailCode =
    (state === 'connecting'
      ? `GET ${pathname}\n正在连接演练引擎…`
      : `GET ${pathname}\n2 秒内未完成加载`) + '\n刷新会重新拉取当前页面';

  return (
    <div className="rf-wrap hd lv">
      <section className="ux rf" data-s={state} aria-label="页面加载提示">
        <div className="rf-h">
          <i aria-hidden="true">
            <svg viewBox="0 0 17 17">
              <path d="M3 14V9M8.5 14V4M14 14v-7" />
            </svg>
          </i>
          <b>玄弈 · 演练场</b>
          <span className="rf-pill" role="status" style={{ '--c': badgeColor } as React.CSSProperties}>
            {badge}
          </span>
        </div>

        <div className="rf-stage">
          <svg className="rf-plug" viewBox="0 0 220 70" aria-hidden="true">
            <g className="rf-L">
              <path className="rf-cord" d="M-14 54C24 54 40 35 72 35" />
              <path className="rf-pr" d="M100 28h14M100 42h14" />
              <rect className="rf-bd" x="68" y="19" width="34" height="32" rx="8" />
            </g>
            <g className="rf-spark">
              <path d="M121 20l-2-7M129 24l5-5M113 24l-5-5M121 50l-2 7M129 46l5 5M113 46l-5 5" />
            </g>
            <g className="rf-R">
              <rect className="rf-bd" x="124" y="17" width="38" height="36" rx="9" />
              <path className="rf-hole" d="M124 28h6M124 42h6" />
              <circle className="rf-led" cx="153" cy="25" r="3" />
              <path className="rf-cord" d="M162 35C188 35 194 16 236 16" />
            </g>
          </svg>

          <h1 className="rf-t">{title}</h1>
          <p className="rf-s">{subtitle}</p>
          <div className="rf-at">
            <span className="rf-dots" aria-hidden="true">
              <i className={state === 'connecting' ? 'cur' : 'f'} />
              <i className={state === 'connecting' ? '' : 'f'} />
              <i className={state === 'error' ? 'f' : ''} />
            </span>
            <span className="rf-cd" aria-live="polite">{status}</span>
          </div>

          <button
            className="rf-more"
            type="button"
            aria-expanded={expanded}
            aria-controls="rf-detail"
            onClick={() => setExpanded(v => !v)}
          >
            详情
            <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" /></svg>
          </button>
          <div className="rf-det" id="rf-detail">
            <div>
              <code>{detailCode}</code>
              {mode === 'error' && reset ? (
                <button className="rf-reset" type="button" onClick={reset}>
                  重新渲染（不刷新）
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <button
          className="rf-go"
          type="button"
          onClick={refresh}
          aria-disabled={state === 'connecting'}
        >
          {state === 'connecting' ? (
            <svg className="rf-ring" viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="10" cy="10" r="8" />
              <circle cx="10" cy="10" r="8" pathLength="100" />
            </svg>
          ) : (
            <svg className="rf-reload" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M16 7V3m0 0h-4m4 0a7 7 0 1 0 1.2 5" />
            </svg>
          )}
          <span>{btnLabel}</span>
        </button>
      </section>
    </div>
  );
}
