'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { planRadarDraw, radarPoint } from '@/lib/personaRadar';

export interface RadarCandidate {
  id: string;
  /** emoji 头像（或盲抽时的 ?） */
  avatar: string;
  /** 名字（盲抽时传占位文案，如「未知画像」） */
  name: string;
}

export interface RadarPersonaDrawProps {
  /** 候选画像池（演练=全部骗子画像；反转=全部普通人画像） */
  candidates: RadarCandidate[];
  /** 抽定后回调具体画像 id（父级据此落定到配置，不再二次随机） */
  onDrawn: (id: string) => void;
  /** 盲抽：节点统一显示 ?，抽定后不点名，报告的揭晓交给下游 */
  blind?: boolean;
  /** 主题色：gold=演练场，danger=反转场 */
  tone?: 'gold' | 'danger';
  /** 已经落定的画像 id（回显用；传入则直接显示锁定态，不自动重抽） */
  drawnId?: string | null;
  /** 注入随机源，便于测试与「换一批」 */
  rnd?: () => number;
  label?: string;
  className?: string;
}

const SPIN_MS = 1600; // 一圈时长，与 Lucian #186 一致
const CENTER = 118;
const RADIUS = 84;

/**
 * 雷达抽取画像：Lucian UX/UI Prompt #186「Find devices」的画像化版本。
 * 中心是「你」，候选画像按角度分布在雷达盘上；点抽取后雷达转两圈，
 * 第一圈按角度依次「发现」节点（连线从中心伸出），第二圈转到目标角度时「锁定」，
 * 锁定节点高亮、连线流动。抽取计划在点击那一刻由 planRadarDraw 一次算定，
 * 动画只负责演出，不在帧回调里重新随机。
 */
export function RadarPersonaDraw({
  candidates,
  onDrawn,
  blind = false,
  tone = 'gold',
  drawnId,
  rnd,
  label = '候选画像',
  className,
}: RadarPersonaDrawProps) {
  const rm = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const initialLockedIndex = drawnId ? candidates.findIndex(c => c.id === drawnId) : -1;
  const [scanning, setScanning] = useState(false);
  const [turn, setTurn] = useState(0);
  const [found, setFound] = useState<Set<number>>(
    () => initialLockedIndex >= 0 ? new Set(candidates.map((_, i) => i)) : new Set(),
  );
  const [lockedIndex, setLockedIndex] = useState<number | null>(initialLockedIndex >= 0 ? initialLockedIndex : null);
  const [lockedId, setLockedId] = useState<string | null>(drawnId ?? null);

  const rafRef = useRef(0);
  const t0Ref = useRef(0);
  const foundCountRef = useRef(0);
  const lockedRef = useRef(false);
  const nodeEls = useRef<(HTMLButtonElement | null)[]>([]);
  const lineEls = useRef<(SVGLineElement | null)[]>([]);
  const rootRef = useRef<HTMLDivElement | null>(null);

  // 外部落定值只在挂载时用于回显（见上方 initialLockedIndex）。
  // 运行期锁定态由 scan() 自己维护，经 onDrawn 回写父级，无需 effect 反向同步，
  // 否则会在渲染后触发级联更新。父级清除 drawnId 时画像模式切换会卸载本组件。
  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  // 回显态：挂载时若已有落定画像，把被发现节点的连线一次画到位
  useEffect(() => {
    if (initialLockedIndex >= 0 && !rm) {
      candidates.forEach((_, i) => reach(i, true));
      lineEls.current[initialLockedIndex]?.classList.add('flow');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 连线动画：从中心延伸到目标节点
  function reach(index: number, out: boolean) {
    const line = lineEls.current[index];
    const node = nodeEls.current[index];
    if (!line || !node) return;
    const from = [+line.getAttribute('x2')!, +line.getAttribute('y2')!];
    const to = out ? [+node.dataset.x!, +node.dataset.y!] : [CENTER, CENTER];
    const start = performance.now();
    const tick = (now: number) => {
      const k = rm ? 1 : Math.max(0, Math.min(1, (now - start) / 320));
      const e = 1 - Math.pow(1 - k, 3);
      line.setAttribute('x2', String(from[0] + (to[0] - from[0]) * e));
      line.setAttribute('y2', String(from[1] + (to[1] - from[1]) * e));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function scan() {
    if (scanning || candidates.length === 0) return;
    // 每次抽取先清空上一轮的高亮与连线
    lineEls.current.forEach(l => {
      if (l) {
        l.setAttribute('x2', String(CENTER));
        l.setAttribute('y2', String(CENTER));
        l.classList.remove('flow');
      }
    });
    setFound(new Set());
    setLockedIndex(null);
    setLockedId(null);
    foundCountRef.current = 0;
    lockedRef.current = false;

    const plan = planRadarDraw(candidates.map(c => c.id), rnd);
    const commit = () => {
      if (!rootRef.current?.isConnected) return;
      setLockedIndex(plan.targetIndex);
      setLockedId(candidates[plan.targetIndex].id);
      lineEls.current[plan.targetIndex]?.classList.add('flow');
      setScanning(false);
      onDrawn(candidates[plan.targetIndex].id);
    };

    if (rm) {
      setFound(new Set(candidates.map((_, i) => i)));
      candidates.forEach((_, i) => reach(i, true));
      commit();
      return;
    }

    setScanning(true);
    t0Ref.current = performance.now();
    const frame = (now: number) => {
      if (!rootRef.current?.isConnected) return;
      const elapsed = now - t0Ref.current;
      const t = (elapsed / SPIN_MS) * 360;
      const capped = Math.min(720, t);
      setTurn(capped);

      // 第一圈：按角度依次发现节点
      if (t <= 360) {
        const newlyFound = new Set<number>();
        plan.nodes.forEach((n, i) => {
          if (t >= n.angle) newlyFound.add(i);
        });
        if (newlyFound.size !== foundCountRef.current) {
          foundCountRef.current = newlyFound.size;
          setFound(newlyFound);
          newlyFound.forEach(i => {
            if (!lockedRef.current || i === plan.targetIndex) reach(i, true);
          });
        }
      } else {
        if (foundCountRef.current !== candidates.length) {
          foundCountRef.current = candidates.length;
          setFound(new Set(candidates.map((_, i) => i)));
          candidates.forEach((_, i) => {
            if (!lockedRef.current || i === plan.targetIndex) reach(i, true);
          });
        }
      }

      // 第二圈：转到目标角度时锁定
      if (t >= plan.lockAtTurn && !lockedRef.current) {
        lockedRef.current = true;
        setLockedIndex(plan.targetIndex);
        setLockedId(candidates[plan.targetIndex].id);
        lineEls.current[plan.targetIndex]?.classList.add('flow');
      }

      if (t < 720) {
        rafRef.current = requestAnimationFrame(frame);
      } else {
        commit();
      }
    };
    rafRef.current = requestAnimationFrame(frame);
  }

  const lockedCandidate = lockedId ? candidates.find(c => c.id === lockedId) : null;
  const displayName = blind ? '某位未知画像' : (lockedCandidate?.name ?? '');

  return (
    <div ref={rootRef} className={`rp radar--${tone}${scanning ? ' is-scan' : ''}${className ? ` ${className}` : ''}`}>
      <div className="rp-rd" role="img" aria-label={`${label}雷达抽取盘`}>
        <div className="rp-sw" aria-hidden="true" style={{ transform: `rotate(${turn}deg)` }} />
        <i className="rp-wv" aria-hidden="true" />
        <i className="rp-wv rp-wv--2" aria-hidden="true" />
        <svg className="rp-ln" viewBox={`0 0 ${CENTER * 2} ${CENTER * 2}`} aria-hidden="true">
          {candidates.map((_, i) => (
            <line key={i} ref={el => { lineEls.current[i] = el; }} x1={CENTER} y1={CENTER} x2={CENTER} y2={CENTER} />
          ))}
        </svg>
        <div className="rp-me" aria-hidden="true">
          <svg viewBox="0 0 18 22"><rect x="2" y="1" width="14" height="20" rx="3" /><path d="M7 17.5h4" /></svg>
        </div>
        {candidates.map((c, i) => {
          const pt = radarPoint((i * 360) / candidates.length, CENTER, RADIUS);
          const seen = found.has(i) || lockedIndex === i;
          const cls = [
            'rp-dv',
            seen ? 'seen' : '',
            lockedIndex === i ? 'on' : '',
          ].filter(Boolean).join(' ');
          return (
            <button
              key={c.id}
              type="button"
              ref={el => {
                nodeEls.current[i] = el;
                if (el) { el.dataset.x = String(pt.x); el.dataset.y = String(pt.y); }
              }}
              className={cls}
              style={{ left: pt.x, top: pt.y }}
              tabIndex={-1}
              aria-hidden="true"
            >
              <span className="rp-dv__emoji">{blind ? '?' : c.avatar}</span>
              <span className="rp-dv__name">{blind ? '未知' : c.name}</span>
            </button>
          );
        })}
      </div>

      <div className="rp-ft">
        <p aria-live="polite">
          {scanning
            ? '正在扫描附近画像…'
            : lockedId
              ? (blind ? '已锁定 · 身份将在报告中揭晓' : `已锁定：${displayName}`)
              : '准备好后，抽取一位画像'}
        </p>
        <button className="rp-sc" type="button" onClick={scan} disabled={scanning || candidates.length === 0}>
          <i aria-hidden="true" />
          <span>{scanning ? '扫描中' : lockedId ? '重新抽取' : '抽取画像'}</span>
        </button>
      </div>
    </div>
  );
}
