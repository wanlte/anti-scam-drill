// src/components/RiskHintBanner.tsx
'use client';

import { ShieldAlert } from 'lucide-react';
import type { TrainRiskBand } from '@/lib/drill/riskAdvice';

interface Props {
  band: TrainRiskBand;
  text: string;
  reasons: string[];
}

const BAND_STYLE: Record<TrainRiskBand, string> = {
  safe: 'border-safe/30 bg-safe-soft text-safe',
  warning: 'border-warning/40 bg-warning-soft text-warning',
  danger: 'border-warning/60 bg-warning-soft text-warning',
  critical: 'border-danger/50 bg-danger-soft text-danger',
};

const BAND_LABEL: Record<TrainRiskBand, string> = {
  safe: '局势平稳',
  warning: '风险抬头',
  danger: '高危推进',
  critical: '红线触发',
};

/** 演练对话中的动态风险提示横幅：档位由 selectTrainRiskBand 纯函数决定，本组件只渲染。 */
export function RiskHintBanner({ band, text, reasons }: Props) {
  return (
    <div
      role="status"
      className={`mx-1 my-2 rounded-control border px-3 py-2 text-[12px] leading-[1.7] ${BAND_STYLE[band]}`}
    >
      <div className="flex items-start gap-2">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        <div className="min-w-0">
          <span className="mr-1.5 font-medium">{BAND_LABEL[band]}</span>
          <span className="text-foreground/85">{text}</span>
          {reasons.length > 0 && (
            <span className="mt-0.5 block text-[11px] text-muted-foreground">
              触发：{reasons.join(' · ')}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
