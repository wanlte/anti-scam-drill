// src/lib/personaRadar.ts
// 雷达抽取画像的纯布局/抽取逻辑：把候选画像均匀铺在雷达盘圆周上，
// 并用可注入的 rnd 选出「锁定目标」及其锁定角度，便于确定性单测。
// 与 randomPick.ts 一致：随机只产生一次抽取计划，动画只负责把计划演出来，
// 不在渲染/帧回调里重新随机，保证「抽中谁」在抽取开始那一刻就落定。

export interface RadarNode {
  id: string;
  /** 雷达盘角度：0=正上方，顺时针递增 */
  angle: number;
}

export interface RadarDrawPlan {
  nodes: RadarNode[];
  /** 被锁定的节点下标；空名单为 -1 */
  targetIndex: number;
  /** 锁定发生在第几度（第二圈：360 + 目标节点角度） */
  lockAtTurn: number;
}

const FULL_TURN = 360;
const TOTAL_TURNS = 2;

/**
 * 生成一次抽取计划：N 个节点均匀分布在 0..360°，
 * 目标由 rnd() 选中，锁定点落在第二圈对应角度（转满一圈先「发现」全部，第二圈再「锁定」）。
 */
export function planRadarDraw(ids: readonly string[], rnd: () => number = Math.random): RadarDrawPlan {
  if (ids.length === 0) {
    return { nodes: [], targetIndex: -1, lockAtTurn: FULL_TURN * TOTAL_TURNS };
  }
  const nodes = ids.map((id, i) => ({ id, angle: (i * FULL_TURN) / ids.length }));
  const raw = Math.floor(rnd() * ids.length);
  // 防御 rnd() 返回 1 或极小负数导致的越界。
  const targetIndex = Math.min(ids.length - 1, Math.max(0, raw));
  const lockAtTurn = FULL_TURN + nodes[targetIndex].angle;
  return { nodes, targetIndex, lockAtTurn };
}

/** 把角度换算成雷达盘坐标（与 CSS conic-gradient 的 0=上、顺时针一致）。 */
export function radarPoint(angle: number, center: number, radius: number): { x: number; y: number } {
  const rad = (angle * Math.PI) / 180;
  return {
    x: center + Math.sin(rad) * radius,
    y: center - Math.cos(rad) * radius,
  };
}
