// 多维心理状态引擎的开关持久化。
// 同构：浏览器才真正读写，Node 环境静默 no-op。

const KEY = 'anti-scam-drill/psychology-engine';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadPsychologyEnabled(): boolean {
  if (!isBrowser()) return false;
  try {
    // 默认开启：只有用户显式关闭（写入 '0'）时才返回关闭状态。
    // 无记录（首次进入）或旧数据都视为开启。
    return window.localStorage.getItem(KEY) !== '0';
  } catch {
    // 隐私模式等无法读取时，保持默认开启
    return true;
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
