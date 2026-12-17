/**
 * Lucian UX/UI Prompt #328：卡片 → 详情的 FLIP 展开动画关键帧。
 * 把原生 demo 里依赖 DOM 的关键帧计算抽成纯函数，便于单测与响应式复用。
 */

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** 卡片相对手机壳容器的本地坐标（逻辑像素）。 */
export interface CardRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 舞台尺寸：默认照搬 #328 的 300×500 手机壳。 */
export interface StageSize {
  width: number;
  height: number;
  heroHeight: number;
  radius: number;
  cardRadius: number;
}

export const U328_STAGE: StageSize = {
  width: 300,
  height: 500,
  heroHeight: 250,
  radius: 30,
  cardRadius: 20,
};

/**
 * 计算卡片在容器本地坐标系中的位置。
 * scale 用于容器被 CSS transform 缩放时把屏幕像素还原成逻辑像素
 * （对应 #328 原生代码里的 k = root.offsetWidth / rect.width）。
 */
export function measureCard(card: Box, root: Box, scale = 1): CardRect {
  return {
    x: (card.left - root.left) * scale,
    y: (card.top - root.top) * scale,
    w: card.width * scale,
    h: card.height * scale,
  };
}

export interface ExpandFrames {
  /** 详情遮罩：从卡片圆角矩形裁切扩展到整个容器。 */
  dt: Keyframe[];
  /** 渐变背景块：从卡片位置放大到容器上半部。 */
  hero: Keyframe[];
  /** 标题：从卡片内文字位置位移到 hero 底部。 */
  ttl: Keyframe[];
}

/**
 * 生成「卡片原位 → 整屏详情」的三组关键帧。
 * 反向播放只需把同一组关键帧以 direction:'reverse' 运行即可收回。
 */
export function expandFrames(c: CardRect, stage: StageSize = U328_STAGE): ExpandFrames {
  const clip0 =
    `inset(${c.y}px ${stage.width - c.x - c.w}px ${stage.height - c.y - c.h}px ${c.x}px round ${stage.cardRadius}px)`;
  const clip1 = `inset(0px 0px 0px 0px round ${stage.radius}px)`;

  const heroFrom =
    `translate(${c.x}px, ${c.y}px) scale(${c.w / stage.width}, ${c.h / stage.heroHeight})`;

  // 卡片内文字块 left:16 / bottom:14；详情内标题落在 heroHeight-8，缩放 .68
  const ttlFrom =
    `translate(${c.x + 16 - 20}px, ${c.y + c.h - 14 - (stage.heroHeight - 8)}px) scale(.68)`;

  return {
    dt: [{ clipPath: clip0 }, { clipPath: clip1 }],
    hero: [{ transform: heroFrom }, { transform: 'none' }],
    ttl: [{ transform: ttlFrom }, { transform: 'none' }],
  };
}
