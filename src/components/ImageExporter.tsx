'use client';

import { useCallback } from 'react';
import type { DrillMetrics, DrillSnapshot } from '@/lib/types';

interface ImageExporterProps {
  snapshot: DrillSnapshot;
  metrics: DrillMetrics;
}

// 纯 canvas 手绘，不引任何第三方库。
// 导出一张 600×900 的 PNG 图卡。

export function ImageExporter({ snapshot, metrics }: ImageExporterProps) {
  const download = useCallback(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 背景
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, 600, 900);

    // 标题
    ctx.fillStyle = '#2b6cb0';
    ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('反诈演练场 · 训练报告', 300, 60);

    // 分隔线
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(40, 80);
    ctx.lineTo(560, 80);
    ctx.stroke();

    // 场景信息
    ctx.fillStyle = '#666';
    ctx.font = '14px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(`场景：${snapshot.scenarioId} · 共 ${snapshot.turns.length} 轮对话`, 300, 108);

    // 评分大数字
    ctx.fillStyle = metrics.level === 'critical' ? '#c53030'
      : metrics.level === 'danger' ? '#c53030'
      : metrics.level === 'warning' ? '#dd6b20'
      : '#2f855a';
    ctx.font = 'bold 120px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(String(metrics.score), 300, 260);

    // 等级标签
    const levelLabel = { safe: '优秀', warning: '良好', danger: '警惕', critical: '高风险' }[metrics.level];
    ctx.fillStyle = ctx.fillStyle;
    ctx.font = 'bold 20px system-ui';
    ctx.fillText(levelLabel, 300, 295);

    // 一句话总结
    ctx.fillStyle = '#333';
    ctx.font = '16px system-ui';
    ctx.textAlign = 'center';
    wrapText(ctx, metrics.summary, 300, 340, 520, 24);

    // 四指标
    ctx.fillStyle = '#2b6cb0';
    ctx.font = 'bold 16px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText('关键指标', 40, 440);
    ctx.fillStyle = '#333';
    ctx.font = '14px system-ui';

    const items = [
      ['独立识别率', `${Math.round(metrics.metrics.recognitionRate * 100)}%`],
      ['挽回率', `${Math.round(metrics.metrics.recoveryRate * 100)}%`],
      ['暴露深度', `${Math.round((1 - metrics.metrics.exposureDepth) * 100)}%`],
      ['资产层漏检', metrics.metrics.assetMiss === 1 ? '⚠ 有漏检' : '✓ 无漏检'],
    ];
    items.forEach(([label, val], i) => {
      const y = 475 + i * 30;
      ctx.fillStyle = '#555';
      ctx.textAlign = 'left';
      ctx.fillText(label, 40, y);
      ctx.fillStyle = i === 3 && metrics.metrics.assetMiss === 1 ? '#c53030' : '#2b6cb0';
      ctx.textAlign = 'right';
      ctx.fillText(val, 560, y);
    });

    // 信号汇总
    ctx.fillStyle = '#2b6cb0';
    ctx.font = 'bold 16px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText('信号汇总', 40, 620);

    let y = 655;
    let idx = 0;
    for (const [sig, info] of metrics.signalBreakdown.entries()) {
      if (y > 820) {
        ctx.fillStyle = '#666';
        ctx.font = '12px system-ui';
        ctx.textAlign = 'left';
        ctx.fillText('… 更多信号见完整版报告', 40, y);
        break;
      }
      ctx.fillStyle = info.isAsset ? '#c53030' : '#dd6b20';
      ctx.font = '14px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText(`• ${sig} × ${info.count}`, 40, y);
      y += 26;
      idx++;
    }

    // 页脚
    ctx.fillStyle = '#999';
    ctx.font = '12px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('反诈演练场 · 数据不出浏览器 · 由 AI 驱动', 300, 875);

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
      className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-2 text-sm hover:border-primary hover:bg-neutral-50 transition"
      title="下载报告图卡为 PNG 图片"
    >
      📷 导出图卡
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
