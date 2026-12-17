'use client';

import { useMemo, useRef, useState } from 'react';
import { SIGNALS } from '@/data/signals';

interface Tip {
  id: string;
  label: string;
  meaning: string;
  action: string;
  layer: 'emotional' | 'asset';
  glyph: string;
}

const TIPS: Tip[] = SIGNALS.map((s) => ({
  id: s.id,
  label: s.label,
  meaning: s.plainMeaning,
  action: s.correctAction,
  layer: s.layer,
  glyph: s.label.charAt(0),
}));

function Mark({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark>{text.slice(idx, idx + q.length)}</mark>
      {text.slice(idx + q.length)}
    </>
  );
}

/** 防诈技巧搜索：仿 Lucian #429 的 combobox 视觉，实时筛选十条信号里的正确动作。
 *  列表用分隔线网格（非卡片堆叠），符合卷宗设计语言。 */
export function TipsSearch() {
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const liveRef = useRef<HTMLParagraphElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TIPS;
    return TIPS.filter(t =>
      `${t.label} ${t.meaning} ${t.action}`.toLowerCase().includes(q),
    );
  }, [query]);

  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');

  return (
    <div className="hd">
      <div className="hd-search-shell">
        <label className="hd-search-field">
          <svg viewBox="0 0 24 24" aria-hidden>
            <circle cx="11" cy="11" r="6.5" />
            <path d="m20 20-4.2-4.2" />
          </svg>
          <input
            ref={inputRef}
            className="hd-search-input"
            type="text"
            role="searchbox"
            aria-label="搜索防诈技巧"
            aria-describedby="hd-search-count"
            placeholder="搜索技巧，例如：验证码、转账、刷单"
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setOpenId(null);
              if (liveRef.current) liveRef.current.textContent = `找到 ${filtered.length} 条技巧`;
            }}
            onKeyDown={e => {
              if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
                e.preventDefault();
                inputRef.current?.focus();
              }
              if (e.key === 'Escape' && query) {
                e.preventDefault();
                setQuery('');
              }
            }}
            autoComplete="off"
            spellCheck={false}
          />
          <kbd className="hd-search-kbd" aria-hidden>
            {mac ? '⌘K' : 'Ctrl K'}
          </kbd>
        </label>
      </div>

      <p className="hd-search-count" id="hd-search-count">
        十格信号 · 命中即停 · 共 {filtered.length} 条
      </p>

      <div className="hd-tip-list">
        {filtered.length === 0 ? (
          <p className="hd-tip-empty">没有匹配的技巧。换个词试试，比如「转账」或「验证码」。</p>
        ) : (
          filtered.map(t => {
            const isAsset = t.layer === 'asset';
            const isOpen = openId === t.id;
            return (
              <div className={`hd-tip${isAsset ? ' is-asset' : ''}${isOpen ? ' is-open' : ''}`} key={t.id}>
                <button
                  type="button"
                  className="hd-tip-row"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : t.id)}
                >
                  <span className="hd-tip-ic" aria-hidden>
                    {t.glyph}
                  </span>
                  <span className="hd-tip-main">
                    <span className="hd-tip-title">
                      <Mark text={t.label} query={query} />
                    </span>
                    <span className="hd-tip-summary">
                      <Mark text={t.meaning} query={query} />
                    </span>
                  </span>
                  <span className="hd-tip-layer">{isAsset ? '资产层' : '情绪层'}</span>
                  <svg className="hd-tip-chev" viewBox="0 0 24 24" aria-hidden>
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
                <div className="hd-tip-action">
                  <div className="hd-tip-action-inner">正确动作：{t.action}</div>
                </div>
              </div>
            );
          })
        )}
      </div>
      <p className="hd-search-live" role="status" ref={liveRef} />
    </div>
  );
}
