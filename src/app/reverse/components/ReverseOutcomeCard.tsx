'use client';

import { ExternalLink, RotateCcw } from 'lucide-react';
import type { ReverseSession } from '@/lib/engine/reverse';

interface BriefLike {
  analysis: {
    familyLabel: string;
    chain: { id: string; label: string; exit?: string }[];
  };
  record?: { caseTitle: string; url: string } | null;
}

interface Props {
  session: ReverseSession;
  brief: BriefLike | null;
  onRestart: () => void;
}

export function ReverseOutcomeCard({ session, brief, onRestart }: Props) {
  const won = session.outcome === 'won';
  const exitPoint = brief?.analysis.chain.find(s => s.id === 'request')?.exit;

  return (
    <div className={`rounded-card border p-4 text-sm ${won ? 'border-primary/30 bg-primary/5' : 'border-danger/30 bg-danger/5'}`}>
      <div className="font-semibold mb-1">
        {won ? '链路演练完成：普通人未通过核实' : '防御成功：话术链被打断'}
      </div>
      <div className="leading-relaxed text-foreground/75 mb-3">{session.outcomeReason}</div>

      {/* 教育核心：退出点与真实案卷，默认展开 */}
      {brief && (
        <div className="mb-3 space-y-2 rounded-control bg-card p-3 text-xs leading-5">
          <div>
            <strong className="text-foreground">现实中的退出点：</strong>
            <span className="text-muted-foreground">{exitPoint ?? '在资金被转走前，任何一次官方渠道核实都能中止骗局。'}</span>
          </div>
          {brief.record && (
            <a
              href={brief.record.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              查看本局真实案卷：{brief.record.caseTitle}
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onRestart}
        className="inline-flex items-center gap-1.5 rounded-control bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition hover:bg-primary-dark"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        再来一局
      </button>
    </div>
  );
}
