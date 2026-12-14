import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { SignalId } from '@/lib/types';
import { SIGNAL_MAP } from '@/data/signals';
import type { DifficultyLevel } from '@/lib/gamification/difficulty';
import { DIFFICULTY_CONFIG } from '@/lib/gamification/difficulty';

interface Hint {
  id: string;
  type: 'signal' | 'stage' | 'strategy';
  title: string;
  content: string;
  autoHide?: number;
}

interface Props {
  signals: SignalId[];
  stage?: string;
  difficulty: DifficultyLevel;
  turnCount: number;
}

export function HintSystem({ signals, stage, difficulty, turnCount }: Props) {
  const [hints, setHints] = useState<Hint[]>([]);
  const config = DIFFICULTY_CONFIG[difficulty];

  useEffect(() => {
    const newHints: Hint[] = [];
    
    // 信号提示（根据 hintFrequency 概率显示）
    if (signals.length > 0 && Math.random() < config.hintFrequency) {
      const labels = signals.map(s => SIGNAL_MAP[s]?.label ?? s).join('、');
      newHints.push({
        id: `signal-${turnCount}`,
        type: 'signal',
        title: '🔍 检测到信号',
        content: `对方话语包含：${labels}`,
        autoHide: 5000,
      });
    }

    // 阶段提示（低难度始终显示）
    if (stage && difficulty <= 2) {
      const stageExits: Record<string, string> = {
        contact: '不继续私聊、不点陌生链接',
        trust: '通过官方渠道核实身份',
        pressure: '暂停30秒，告诉家人或老师',
        request: '坚决拒绝转账、验证码、屏幕共享',
        review: '立即终止对话并报警',
      };
      newHints.push({
        id: `stage-${turnCount}`,
        type: 'stage',
        title: `📍 当前阶段：${stage}`,
        content: stageExits[stage] ?? '保持警惕',
        autoHide: 6000,
      });
    }

    setHints(newHints);
    
    // 自动隐藏
    const timers = newHints
      .filter(h => h.autoHide)
      .map(h => setTimeout(() => {
        setHints(prev => prev.filter(p => p.id !== h.id));
      }, h.autoHide));
    
    return () => timers.forEach(clearTimeout);
  }, [signals, stage, difficulty, turnCount, config.hintFrequency]);

  const dismiss = (id: string) => {
    setHints(prev => prev.filter(h => h.id !== id));
  };

  if (hints.length === 0) return null;

  return (
    <div className="space-y-2 px-4 py-2">
      {hints.map(hint => (
        <div
          key={hint.id}
          className="flex items-start gap-2 rounded-control border border-primary/20 bg-primary/5 px-3 py-2 text-xs animate-in fade-in slide-in-from-top-2"
        >
          <div className="flex-1">
            <div className="font-medium text-foreground">{hint.title}</div>
            <div className="text-muted-foreground">{hint.content}</div>
          </div>
          <button
            type="button"
            onClick={() => dismiss(hint.id)}
            className="shrink-0 text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
