import { EVIDENCE_CASES, type EvidenceCase } from '@/data/cases';

function pickCases(): EvidenceCase[] {
  const seen = new Set<string>();
  const picked: EvidenceCase[] = [];
  for (const c of EVIDENCE_CASES) {
    if (seen.has(c.analysis.family)) continue;
    seen.add(c.analysis.family);
    picked.push(c);
    if (picked.length >= 8) break;
  }
  return picked;
}

const CASES = pickCases();

const AVATAR_COLORS = ['#6366F1', '#0EA5E9', '#EC4899', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444', '#14B8A6'];

function CaseCard({ c, index, clone }: { c: EvidenceCase; index: number; clone: boolean }) {
  return (
    <a
      className="hd-case"
      href={c.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${c.caseTitle}，查看原始通报（新窗口打开）`}
      aria-hidden={clone || undefined}
      tabIndex={clone ? -1 : undefined}
    >
      <div className="hd-case-head">
        <span className="hd-case-no">档案 {String(index + 1).padStart(2, '0')}</span>
        <span className="hd-case-stars" aria-label="来自公开通报">★★★★★</span>
      </div>
      <p className="hd-case-title">{c.caseTitle}</p>
      <span className="hd-case-type">{c.fraudType}</span>
      <div className="hd-case-flags">
        {c.keyRedFlags.slice(0, 2).map((flag, i) => (
          <mark key={i}>#{flag}</mark>
        ))}
      </div>
      <p className="hd-case-tip">{c.officialTip}</p>
      <div className="hd-case-meta">
        <span className="hd-case-avatar" style={{ background: AVATAR_COLORS[index % AVATAR_COLORS.length] }} aria-hidden>
          {c.sourceName.charAt(0)}
        </span>
        <span className="hd-case-byline">
          <b>{c.sourceName}</b>
          <small>{c.publishedAt} · {c.region}</small>
        </span>
        <svg className="hd-case-arrow" width="16" height="16" viewBox="0 0 24 24" aria-hidden>
          <path d="M7 17 17 7M8 7h9v9" />
        </svg>
      </div>
    </a>
  );
}

/** 横向轮播的信息库：精选真实案例，按行为族去重取 8 条。
 *  纯 CSS marquee，hover / focus 暂停；reduced-motion 时改为可横向滚动。 */
export function CaseCarousel() {
  return (
    <div className="hd-carousel-viewport">
      <div className="hd-carousel-track">
        {CASES.map((c, i) => (
          <CaseCard key={c.id} c={c} index={i} clone={false} />
        ))}
        {CASES.map((c, i) => (
          <CaseCard key={`${c.id}-clone`} c={c} index={i} clone />
        ))}
      </div>
    </div>
  );
}
