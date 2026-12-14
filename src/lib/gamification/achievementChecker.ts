import type { AchievementId } from './achievement';
import { hasAchievement } from './achievement';
import type { ReverseSession } from '@/lib/engine/reverse';

export function checkAchievements(
  session: ReverseSession,
  allSignals: string[],
  winStreak: number = 0,
): AchievementId[] {
  const newAchievements: AchievementId[] = [];

  if (session.outcome !== 'won') {
    return newAchievements;
  }

  // 首杀成就
  if (!hasAchievement('first_win')) {
    newAchievements.push('first_win');
  }

  // 连胜成就
  if (winStreak >= 3 && !hasAchievement('win_streak_3')) {
    newAchievements.push('win_streak_3');
  }

  if (winStreak >= 5 && !hasAchievement('win_streak_5')) {
    newAchievements.push('win_streak_5');
  }

  if (winStreak >= 10 && !hasAchievement('master_detective')) {
    newAchievements.push('master_detective');
  }

  // 速度成就
  if (session.turns <= 3 && !hasAchievement('speed_demon')) {
    newAchievements.push('speed_demon');
  }

  // 信号专家成就
  const uniqueSignals = new Set(allSignals);
  if (uniqueSignals.size >= 5 && !hasAchievement('signal_expert')) {
    newAchievements.push('signal_expert');
  }

  return newAchievements;
}
