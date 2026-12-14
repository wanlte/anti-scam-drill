import { computeRank } from '@/lib/score/rank';

export function RankBadge() {
  const rank = computeRank();
  return (
    <div className="flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs">
      <span className="text-base leading-none">{rank.badge}</span>
      <span className="font-medium text-foreground">{rank.name}</span>
      <span className="text-muted-foreground">
        {rank.next === Infinity ? 'MAX' : `${Math.round(rank.progress * 100)}%`}
      </span>
    </div>
  );
}
