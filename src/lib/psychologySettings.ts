// 多维心理状态引擎的开关持久化。
// 同构：浏览器才真正读写，Node 环境静默 no-op。

const KEY = 'anti-scam-drill/psychology-engine';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadPsychologyEnabled(): boolean {
  if (!isBrowser()) return false;
  try {
    return window.localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function savePsychologyEnabled(enabled: boolean): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(KEY, enabled ? '1' : '0');
  } catch {
    /* quota / privacy mode */
  }
}
