import { describe, expect, it } from 'vitest';
import { expandFrames, measureCard, U328_STAGE, type StageSize } from './expandFrames';

describe('measureCard', () => {
  it('按容器原点把卡片屏幕坐标换算为本地坐标', () => {
    const rect = measureCard(
      { left: 120, top: 210, width: 272, height: 118 },
      { left: 100, top: 200, width: 300, height: 500 },
    );
    expect(rect).toEqual({ x: 20, y: 10, w: 272, h: 118 });
  });

  it('容器被缩放时用 scale 还原逻辑像素', () => {
    const rect = measureCard(
      { left: 140, top: 240, width: 136, height: 59 },
      { left: 100, top: 200, width: 150, height: 250 },
      2,
    );
    expect(rect).toEqual({ x: 80, y: 80, w: 272, h: 118 });
  });
});

describe('expandFrames', () => {
  const card = { x: 16, y: 276, w: 268, h: 118 };

  it('dt 从卡片圆角矩形裁切展开到整壳圆角', () => {
    const { dt } = expandFrames(card);
    expect(dt[0].clipPath).toBe('inset(276px 16px 106px 16px round 20px)');
    expect(dt[1].clipPath).toBe('inset(0px 0px 0px 0px round 30px)');
  });

  it('hero 从卡片位置与尺寸缩放铺到上半屏', () => {
    const { hero } = expandFrames(card);
    expect(hero[0].transform).toBe('translate(16px, 276px) scale(0.8933333333333333, 0.472)');
    expect(hero[1].transform).toBe('none');
  });

  it('ttl 从卡片内文字位置位移到 hero 底部', () => {
    const { ttl } = expandFrames(card);
    // x: 16+16-20=12；y: 276+118-14-242=138
    expect(ttl[0].transform).toBe('translate(12px, 138px) scale(.68)');
    expect(ttl[1].transform).toBe('none');
  });

  it('支持自定义舞台尺寸（响应式缩小手机壳）', () => {
    const stage: StageSize = { width: 240, height: 400, heroHeight: 200, radius: 24, cardRadius: 16 };
    const { dt, hero } = expandFrames({ x: 10, y: 220, w: 220, h: 100 }, stage);
    expect(dt[0].clipPath).toBe('inset(220px 10px 80px 10px round 16px)');
    expect(dt[1].clipPath).toBe('inset(0px 0px 0px 0px round 24px)');
    expect(hero[0].transform).toBe('translate(10px, 220px) scale(0.9166666666666666, 0.5)');
  });

  it('默认舞台即 #328 原生 300×500 参数', () => {
    expect(U328_STAGE).toEqual({ width: 300, height: 500, heroHeight: 250, radius: 30, cardRadius: 20 });
  });
});
