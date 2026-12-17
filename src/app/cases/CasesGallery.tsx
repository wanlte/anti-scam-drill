'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { buttonClass } from '@/components/ui/button';
import { Disclosure } from '@/components/ui/disclosure';
import { Empty } from '@/components/ui/empty';
import { Field } from '@/components/ui/field';
import { NightCard } from '@/components/ui/night-card';
import type { CaseGroup } from '@/lib/cases/groups';

export function CasesGallery({ groups }: { groups: CaseGroup[] }) {
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState('all');

  const families = useMemo(() => {
    const map = new Map<string, string>();
    for (const group of groups) {
      for (const c of group.cases) map.set(c.analysis.family, c.analysis.familyLabel);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1], 'zh-CN'));
  }, [groups]);

  const filteredGroups = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return groups
      .map(group => ({
        signal: group.signal,
        cases: group.cases.filter(c => {
          if (family !== 'all' && c.analysis.family !== family) return false;
          if (!keyword) return true;
          return [c.caseTitle, c.fraudType, c.evidenceQuote, c.sourceName, c.analysis.familyLabel]
            .join(' ')
            .toLowerCase()
            .includes(keyword);
        }),
      }))
      .filter(group => group.cases.length > 0);
  }, [groups, query, family]);

  const total = filteredGroups.reduce((sum, g) => sum + g.cases.length, 0);
  const hasFilter = query.trim() !== '' || family !== 'all';

  return (
    <div className="flex flex-col gap-6">
      <div className="reveal">
        <div className="flex flex-wrap items-center gap-2">
          <p className="type-eyebrow">案例库</p>
          <Badge tone="neutral">{total} 条</Badge>
        </div>
        <h1 className="type-h2 mt-2 text-[var(--moon)]">真实案例，按信号归档</h1>
        <p className="mt-2 max-w-[56ch] text-sm leading-relaxed text-[var(--moon-dim)]">
          每条都露出机构与日期，方便你二次核对。署名「未二次核验」的，以原始发布机构为准。
        </p>
      </div>

      <NightCard pad={16}>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_220px] sm:items-end">
          <Field
            id="cases-search"
            label="搜案例"
            size="sm"
            value={query}
            onChange={setQuery}
            placeholder="标题、类型、来源…"
          />
          <div className="flex flex-col gap-2">
            <label htmlFor="cases-family" className="text-sm font-medium text-[var(--moon)]">
              诈骗类型
            </label>
            <select
              id="cases-family"
              value={family}
              onChange={e => setFamily(e.target.value)}
              className="h-9 w-full rounded-[var(--radius)] border border-[var(--moon-faint)] bg-[var(--night-0)] px-3 text-sm text-[var(--moon)] focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <option value="all">全部类型</option>
              {families.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </NightCard>

      {filteredGroups.length === 0 ? (
        <Empty
          title="没有匹配的案例"
          description="换一个关键词，或把诈骗类型改回全部。"
          action={
            <button
              type="button"
              className={buttonClass({ variant: 'outline', size: 'sm' })}
              onClick={() => {
                setQuery('');
                setFamily('all');
              }}
            >
              清空筛选
            </button>
          }
        />
      ) : (
        <Disclosure
          key={hasFilter ? 'filtered' : 'all'}
          defaultOpen={hasFilter ? filteredGroups.map(g => g.signal.id) : []}
          items={filteredGroups.map(group => ({
            id: group.signal.id,
            title: (
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-serif text-base text-[var(--moon)]">{group.signal.label}</span>
                <Badge tone="neutral">{group.cases.length} 条</Badge>
              </span>
            ),
            content: (
              <div className="flex flex-col gap-3 pb-2">
                {group.cases.map(c => (
                  <article
                    key={c.id}
                    className="rounded-[var(--radius)] border border-[var(--night-line)] bg-[var(--night-1)] px-4 py-3"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-base text-[var(--moon)]">{c.caseTitle}</h3>
                      <Badge tone="warning">未二次核验</Badge>
                    </div>
                    <p className="mt-1 text-xs text-[var(--moon-dim)]">
                      {c.analysis.familyLabel} · {c.fraudType}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--moon)]">{c.evidenceQuote}</p>
                    <p className="mt-2 text-xs text-[var(--moon-dim)]">
                      {c.sourceName} · {c.publishedAt}
                      {c.url && (
                        <>
                          {' · '}
                          <a
                            href={c.url}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="text-[var(--moon)] underline decoration-[var(--night-line)] underline-offset-4"
                          >
                            原文链接
                          </a>
                        </>
                      )}
                    </p>
                  </article>
                ))}
              </div>
            ),
          }))}
        />
      )}

      <p className="text-sm text-[var(--moon-dim)]">
        处理完了，想把对应那一格练熟？{' '}
        <Link href="/#wall" className="text-[var(--moon)] underline decoration-[var(--night-line)] underline-offset-4">
          回演练场挑一剂
        </Link>
        。
      </p>
    </div>
  );
}
