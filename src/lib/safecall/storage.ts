// 止血页（/safecall）本地状态：三选自查 + 六步清单时间戳。
// 独立桶，绝不读写 quiz / practice 键；本页无进度、无计分、无燃烧动画。

export type SelfTestAnswer = 'yes' | 'unsure' | 'no';

export interface SelfTestRecord {
  answer: SelfTestAnswer;
  at: number;
}

export interface ChecklistRecord {
  /** 已勾选的步骤 id */
  checked: string[];
  /** step id → 勾选时间戳（ms） */
  stamps: Record<string, number>;
}

const SELF_TEST_KEY = 'safecall.selfTest';
const CHECKLIST_KEY = 'safecall.checklist';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadSelfTest(): SelfTestRecord | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(SELF_TEST_KEY);
    return raw ? (JSON.parse(raw) as SelfTestRecord) : null;
  } catch {
    return null;
  }
}

export function saveSelfTest(answer: SelfTestAnswer, now: number = Date.now()): SelfTestRecord {
  const record: SelfTestRecord = { answer, at: now };
  if (!isBrowser()) return record;
  try {
    window.localStorage.setItem(SELF_TEST_KEY, JSON.stringify(record));
  } catch {
    // ignore
  }
  return record;
}

export function loadChecklist(): ChecklistRecord {
  if (!isBrowser()) return { checked: [], stamps: {} };
  try {
    const raw = window.localStorage.getItem(CHECKLIST_KEY);
    if (!raw) return { checked: [], stamps: {} };
    const parsed = JSON.parse(raw) as Partial<ChecklistRecord>;
    return { checked: parsed.checked ?? [], stamps: parsed.stamps ?? {} };
  } catch {
    return { checked: [], stamps: {} };
  }
}

export function toggleChecklistStep(
  id: string,
  now: number = Date.now(),
): ChecklistRecord {
  const current = loadChecklist();
  const has = current.checked.includes(id);
  const next: ChecklistRecord = has
    ? {
        checked: current.checked.filter(x => x !== id),
        stamps: Object.fromEntries(Object.entries(current.stamps).filter(([k]) => k !== id)),
      }
    : { checked: [...current.checked, id], stamps: { ...current.stamps, [id]: now } };
  if (isBrowser()) {
    try {
      window.localStorage.setItem(CHECKLIST_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function clearSafecallState(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(SELF_TEST_KEY);
    window.localStorage.removeItem(CHECKLIST_KEY);
  } catch {
    // ignore
  }
}
