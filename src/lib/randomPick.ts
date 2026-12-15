// src/lib/randomPick.ts
// 开局前随机抽取的统一工具：可注入 rnd 以便单测给定调用序列 → 确定输出。
// 设计约束：随机值必须在「点开始」那一刻落定并写入 URL/store，
// 对话运行时（ChatStream / HintSystem / API）绝不重新随机，
// 否则报告页与盲抽揭晓会和实际对局不一致。

/** 哨兵值：UI 选中态里表示"开局时再抽"，永远不允许流入 store/URL/session */
export const RANDOM_SENTINEL = 'random';

/** 名单里除 exclude 外随机一个 id（演练：盲抽时避免风格==场景默认） */
export function pickRandomId(ids: readonly string[], opts?: { exclude?: string; rnd?: () => number }): string {
  const rnd = opts?.rnd ?? Math.random;
  let pool = ids.length > 0 ? [...ids] : [];
  if (opts?.exclude) {
    const filtered = pool.filter(id => id !== opts.exclude);
    if (filtered.length > 0) pool = filtered; // 过滤后为空则退回全池，保证有返回值
  }
  if (pool.length === 0) throw new Error('pickRandomId: 空名单，无法抽取');
  return pool[Math.floor(rnd() * pool.length)];
}

/** 演练：从全部骗子画像 id 中随机抽一个（getAllScammerPersonas().map(p => p.id) 为池） */
export function pickRandomScammerId(allIds: readonly string[], opts?: { exclude?: string; rnd?: () => number }): string {
  return pickRandomId(allIds, opts);
}

/** 反转：从全部普通人 id 中随机抽一个 */
export function pickRandomCivilianId(allIds: readonly string[], opts?: { rnd?: () => number }): string {
  return pickRandomId(allIds, opts);
}

/** 演练点"开始"时落定：哨兵 → 具体 id；其余原样透传。返回值保证可安全写入 URL/store。 */
export function resolveTrainPersonaId(
  personaId: string,
  allScammerIds: readonly string[],
  opts?: { exclude?: string; rnd?: () => number },
): string {
  if (personaId === RANDOM_SENTINEL) return pickRandomScammerId(allScammerIds, opts);
  return personaId;
}
