// 成就系统：简化版，6-8 个核心成就

export type AchievementId =
  | 'first_win'           // 首杀：首次识别诈骗成功
  | 'win_streak_3'        // 连胜：连续 3 次正确识别
  | 'win_streak_5'        // 五连胜：连续 5 次正确识别
  | 'speed_demon'         // 速度恶魔：3 轮内完成识别
  | 'master_detective'    // 神探：连续 10 次正确识别
  | 'signal_expert';      // 信号专家：单局检测 5 种以上信号
// 注：'all_types'（全能：识别所有诈骗类型）已暂时移除——跨会话类型追踪尚未实现，
// 保留在类型联合中会产生永远无法从 ACHIEVEMENTS 命中的幽灵 id，故一并注释。

export interface Achievement {
  id: AchievementId;
  name: string;
  description: string;
  icon: string;
  condition: () => boolean;
}

const ACHIEVEMENT_KEY = 'anti-scam-drill/achievements';

// 内存回退（测试环境 / SSR）
const memoryStore = new Map<string, unknown>();

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function read<T>(key: string, fallback: T): T {
  if (isBrowser()) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }
  // 非浏览器环境使用内存存储
  return (memoryStore.get(key) as T) ?? fallback;
}

function write(key: string, value: unknown): void {
  if (isBrowser()) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // 隐私模式 / quota 超限：静默忽略
    }
  } else {
    memoryStore.set(key, value);
  }
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_win',
    name: '初露锋芒',
    description: '首次成功识别诈骗',
    icon: '🎯',
    condition: () => false, // 运行时检测
  },
  {
    id: 'win_streak_3',
    name: '三连胜',
    description: '连续 3 次正确识别诈骗',
    icon: '🔥',
    condition: () => false,
  },
  {
    id: 'win_streak_5',
    name: '五连胜',
    description: '连续 5 次正确识别诈骗',
    icon: '💫',
    condition: () => false,
  },
  {
    id: 'speed_demon',
    name: '神速',
    description: '3 轮内完成诈骗识别',
    icon: '⚡',
    condition: () => false,
  },
  // TODO: all_types 成就暂时禁用——跨会话诈骗类型追踪需要大量额外工作，
  // 当前检测逻辑无法正确判断，导致该成就永远无法解锁。
  // 待后续实现跨会话类型追踪后再启用。
  // {
  //   id: 'all_types',
  //   name: '全能侦探',
  //   description: '识别所有类型的诈骗',
  //   icon: '🏆',
  //   condition: () => false,
  // },
  {
    id: 'master_detective',
    name: '神探',
    description: '连续 10 次正确识别诈骗',
    icon: '👑',
    condition: () => false,
  },
  {
    id: 'signal_expert',
    name: '信号专家',
    description: '单局检测 5 种以上信号',
    icon: '🔍',
    condition: () => false,
  },
];

export function loadAchievements(): AchievementId[] {
  return read<AchievementId[]>(ACHIEVEMENT_KEY, []);
}

export function saveAchievement(id: AchievementId): void {
  const achievements = loadAchievements();
  if (!achievements.includes(id)) {
    achievements.push(id);
    write(ACHIEVEMENT_KEY, achievements);
  }
}

export function hasAchievement(id: AchievementId): boolean {
  return loadAchievements().includes(id);
}

// 测试辅助：清除内存存储
export function _clearMemoryStore(): void {
  memoryStore.clear();
}
