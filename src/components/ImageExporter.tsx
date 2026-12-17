'use client';

import { useCallback } from 'react';
import { Camera } from 'lucide-react';
import type { DrillMetrics, DrillSnapshot } from '@/lib/types';

interface ImageExporterProps {
  snapshot: DrillSnapshot;
  metrics: DrillMetrics;
}

// 纯 canvas 手绘，不引任何第三方库。
// 导出一张 600×900 的 PNG 图卡。
//
// 配色跟随「卷宗」：宣纸底、墨字、朱砂只给损失项。
// 这里不能用 CSS 变量——canvas 不读 class，只能重复一份色值。

const INK = '#1a1611';
const PAPER = '#faf7f2';
const RULE = '#e5ddd0';
const ACCENT = '#a8322a';
const MUTED = '#6b6253';
const FAINT = '#8a8070';

export function ImageExporter({ snapshot, metrics }: ImageExporterProps) {
  const download = useCallback(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 背景
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, 600, 900);

    // 标题
    ctx.fillStyle = INK;
    ctx.font = 'bold 26px "Songti SC", SimSun, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('反诈演练场 · 训练报告', 300, 58);

    // 分隔线
    ctx.strokeStyle = RULE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(40, 80);
    ctx.lineTo(560, 80);
    ctx.stroke();

    // 场景信息
    ctx.fillStyle = MUTED;
    ctx.font = '14px system-ui, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`场景：${snapshot.scenarioId} · 共 ${snapshot.turns.length} 轮对话`, 300, 110);

    // 评分大数字
    ctx.fillStyle = metrics.level === 'critical' || metrics.level === 'danger'
      ? ACCENT
      : metrics.level === 'warning'
      ? '#96701a'
      : '#2c6b57';
    ctx.font = 'bold 112px Georgia, "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(metrics.score), 300, 258);

    // 等级标签
    const levelLabel = { safe: '优秀', warning: '良好', danger: '警惕', critical: '高风险' }[metrics.level];
    ctx.font = 'bold 18px system-ui, "PingFang SC", sans-serif';
    ctx.fillText(levelLabel, 300, 292);

    // 一句话总结
    ctx.fillStyle = INK;
    ctx.font = '15px system-ui, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    wrapText(ctx, metrics.summary, 300, 336, 520, 24);

    // 四指标
    ctx.fillStyle = FAINT;
    ctx.font = 'bold 13px system-ui, "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('关键指标', 40, 440);
    ctx.strokeStyle = RULE;
    ctx.beginPath();
    ctx.moveTo(40, 450);
    ctx.lineTo(560, 450);
    ctx.stroke();

    const items = [
      ['独立识别率', `${Math.round(metrics.metrics.recognitionRate * 100)}%`],
      ['挽回率', `${Math.round(metrics.metrics.recoveryRate * 100)}%`],
      ['暴露深度', `${Math.round((1 - metrics.metrics.exposureDepth) * 100)}%`],
      ['资产层漏检', metrics.metrics.assetMiss === 1 ? '有漏检' : '无漏检'],
    ];
    items.forEach(([label, val], i) => {
      const y = 478 + i * 30;
      ctx.font = '14px system-ui, "PingFang SC", sans-serif';
      ctx.fillStyle = MUTED;
      ctx.textAlign = 'left';
      ctx.fillText(label, 40, y);
      ctx.fillStyle = i === 3 && metrics.metrics.assetMiss === 1 ? ACCENT : INK;
      ctx.textAlign = 'right';
      ctx.fillText(val, 560, y);
    });

    // 信号汇总
    ctx.fillStyle = FAINT;
    ctx.font = 'bold 13px system-ui, "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('信号汇总', 40, 618);
    ctx.strokeStyle = RULE;
    ctx.beginPath();
    ctx.moveTo(40, 628);
    ctx.lineTo(560, 628);
    ctx.stroke();

    let y = 656;
    for (const [sig, info] of metrics.signalBreakdown.entries()) {
      if (y > 820) {
        ctx.fillStyle = FAINT;
        ctx.font = '12px system-ui, "PingFang SC", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('… 更多信号见完整版报告', 40, y);
        break;
      }
      ctx.fillStyle = info.isAsset ? ACCENT : MUTED;
      ctx.font = '14px system-ui, "PingFang SC", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`· ${sig} × ${info.count}`, 40, y);
      y += 26;
    }

    // 页脚
    ctx.fillStyle = FAINT;
    ctx.font = '12px system-ui, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('反诈演练场 · 数据不出浏览器 · 由 AI 驱动', 300, 872);

    // 下载
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `anti-scam-report-${snapshot.scenarioId}-${snapshot.settledAt}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 'image/png');
  }, [snapshot, metrics]);

  return (
    <button
      onClick={download}
      className="inline-flex h-11 items-center gap-2 rounded-night border border-border bg-card px-4 text-[13px] font-medium text-foreground transition-colors hover:border-[var(--moon-faint)] hover:bg-muted"
      title="下载报告图卡为 PNG 图片"
    >
      <Camera className="h-4 w-4 text-muted-foreground" />
      导出图卡
    </button>
  );
}

// 工具：canvas 自动换行
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split('');
  let line = '';
  let y = startY;
  for (const char of words) {
    const testLine = line + char;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.textAlign = 'center';
      ctx.fillText(line, centerX, y);
      line = char;
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.textAlign = 'center';
    ctx.fillText(line, centerX, y);
  }
}
