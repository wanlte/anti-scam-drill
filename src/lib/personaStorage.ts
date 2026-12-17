import type { Persona, CivilianPersona } from '@/lib/types';

// 自定义画像 + 反诈段位的 localStorage 持久化。
// 同构：浏览器才真正读写，Node 环境静默 no-op。

const CUSTOM_PERSONA_KEY = 'anti-scam-drill/custom-personas';
const CUSTOM_CIVILIAN_KEY = 'anti-scam-drill/custom-civilians';
const SELECTED_PERSONA_KEY = 'anti-scam-drill/selected-persona';
const RANK_KEY = 'anti-scam-drill/rank';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function read<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 隐私模式 / quota 超限：静默忽略
  }
}

// ========= 自定义画像 CRUD =========

export function loadCustomPersonas(): Persona[] {
  return read<Persona[]>(CUSTOM_PERSONA_KEY, []);
}

export function saveCustomPersona(persona: Persona): Persona[] {
  const list = loadCustomPersonas();
  const idx = list.findIndex(p => p.id === persona.id);
  if (idx >= 0) list[idx] = persona;
  else list.push(persona);
  write(CUSTOM_PERSONA_KEY, list);
  return list;
}

export function deleteCustomPersona(id: string): Persona[] {
  const list = loadCustomPersonas().filter(p => p.id !== id);
  write(CUSTOM_PERSONA_KEY, list);
  return list;
}

// ========= 自定义普通人画像（反转场 AI 普通人）CRUD =========

export function loadCustomCivilians(): CivilianPersona[] {
  return read<CivilianPersona[]>(CUSTOM_CIVILIAN_KEY, []);
}

export function saveCustomCivilian(persona: CivilianPersona): CivilianPersona[] {
  const list = loadCustomCivilians();
  const idx = list.findIndex(p => p.id === persona.id);
  if (idx >= 0) list[idx] = persona;
  else list.push(persona);
  write(CUSTOM_CIVILIAN_KEY, list);
  return list;
}

export function deleteCustomCivilian(id: string): CivilianPersona[] {
  const list = loadCustomCivilians().filter(p => p.id !== id);
  write(CUSTOM_CIVILIAN_KEY, list);
  return list;
}

// ========= 最近选择的画像 =========

export function saveSelectedPersona(personaId: string): void {
  write(SELECTED_PERSONA_KEY, personaId);
}

export function loadSelectedPersona(): string | null {
  return read<string | null>(SELECTED_PERSONA_KEY, null);
}

// ========= 反诈段位（可玩性评分，累计制）=========

export interface RankState {
  /** 累计经验值 */
  xp: number;
  /** 累计完成演练次数 */
  drills: number;
  /** 反转挑战胜场 */
  reverseWins: number;
}

export function loadRank(): RankState {
  return read<RankState>(RANK_KEY, { xp: 0, drills: 0, reverseWins: 0 });
}

/** 一次演练结算后累加经验（score 0-100 → xp 直接累加） */
export function addDrillScore(score: number): RankState {
  const rank = loadRank();
  rank.xp += Math.max(0, Math.round(score));
  rank.drills += 1;
  write(RANK_KEY, rank);
  return rank;
}

/** 反转挑战胜利累加经验 */
export function addReverseWin(): RankState {
  const rank = loadRank();
  rank.xp += 50;
  rank.reverseWins += 1;
  write(RANK_KEY, rank);
  return rank;
}
