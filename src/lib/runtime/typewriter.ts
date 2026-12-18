// 逐字打字机的纯逻辑。
// 显示进度（revealedLen）与生成进度（target.length）解耦：
// 模型一口气返回全文时，UI 仍按固定步长逐字吐；模型慢慢流式吐时，
// 显示追上已生成部分后会停下等待，不会出现"抢跑"或空白。

export interface TypewriterStep {
  /** 本 tick 之后已显示的字符数（永远 clamp 在 [0, target.length]） */
  revealedLen: number;
  /** 本 tick 之后应显示的文本 */
  text: string;
  /** 是否已把当前 target 全部吐完 */
  caughtUp: boolean;
}

/**
 * 推进一步打字机。
 * @param target 目标全文（SSE chunk 或本地引擎的产出，可能仍在增长）
 * @param revealedLen 上一次已显示的字符数
 * @param step 每个 tick 前进几个字符，默认 1
 */
export function advanceTypewriter(
  target: string,
  revealedLen: number,
  step = 1,
): TypewriterStep {
  const safeLen = Math.max(0, Math.min(revealedLen, target.length));
  const nextLen = Math.min(target.length, safeLen + Math.max(1, step));
  return {
    revealedLen: nextLen,
    text: target.slice(0, nextLen),
    caughtUp: nextLen >= target.length,
  };
}
