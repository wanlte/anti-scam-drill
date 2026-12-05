import { loadRank, type RankState } from '@/lib/personaStorage';

// 反诈段位（可玩性评分，累计制）。
// xp 累计 → 青铜 → 白银 → 黄金 → 铂金 → 钻石 → 王者。

export interface RankInfo {
  /** 段位名称 */
  name: string;
  /** emoji 徽章 */
  badge: string;
  /** 当前段位起始 xp */
  floor: number;
  /** 升到下一段位所需 xp（王者为 Infinity） */
  next: number;
  /** 当前段位内的进度 0-1 */
  progress: number;
}

const TIERS: { name: string; badge: string; floor: number }[] = [
  { name: '青铜', badge: '🥉', floor: 0 },
  { name: '白银', badge: '🥈', floor: 100 },
  { name: '黄金', badge: '🥇', floor: 300 },
  { name: '铂金', badge: '💠', floor: 600 },
  { name: '钻石', badge: '💎', floor: 1000 },
  { name: '王者', badge: '👑', floor: 1600 },
];

export function computeRank(rank?: RankState): RankInfo {
  const state = rank ?? loadRank();
  const xp = state.xp;
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (xp >= TIERS[i].floor) {
      const next = i + 1 < TIERS.length ? TIERS[i + 1].floor : Infinity;
      const span = next - TIERS[i].floor;
      const progress = span === Infinity ? 1 : Math.min(1, (xp - TIERS[i].floor) / span);
      return {
        name: TIERS[i].name,
        badge: TIERS[i].badge,
        floor: TIERS[i].floor,
        next,
        progress,
      };
    }
  }
  return { name: '青铜', badge: '🥉', floor: 0, next: 100, progress: 0 };
}
