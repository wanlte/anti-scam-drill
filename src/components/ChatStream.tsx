'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useDrillStore } from '@/store/drillStore';
import { runTurn } from '@/lib/runtime/orchestrator';
import { getScenario } from '@/data/scenarios';
import { Typewriter } from './Typewriter';
import { TurnProgress } from './TurnProgress';

interface ChatStreamProps {
  scenarioId: string;
  blind?: boolean;
}

// 演练对话主界面。同构：降级/完整模式都走 runTurn，界面无感知。
// blind=true 时隐藏场景名称，避免用户提前知道剧情而失去"不确定性"这一训练价值。

export function ChatStream({ scenarioId, blind = false }: ChatStreamProps) {
  const router = useRouter();
  const scenario = getScenario(scenarioId);
  const store = useDrillStore();
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [showTypewriter, setShowTypewriter] = useState(false);
  const typewriterTimerRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 首次进入：启动演练 + 显示开场白
  useEffect(() => {
    if (store.phase === 'idle' || store.scenarioId !== scenarioId) {
      store.startDrill(scenarioId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarioId]);

  // 打字机动画定时器清理（组件卸载时防止泄漏）
  useEffect(() => {
    return () => {
      if (typewriterTimerRef.current) {
        clearTimeout(typewriterTimerRef.current);
      }
    };
  }, []);

  // settled 后跳转报告
  useEffect(() => {
    if (store.phase === 'settled' && store.snapshot) {
      // 保存到 history
      import('@/lib/storage').then(m => m.saveHistory(store.snapshot!));
      const sid = store.snapshot.scenarioId;
      router.push(`/report?scenario=${sid}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.phase]);

  const handleSubmit = useCallback(async () => {
    const text = input.trim();
    if (!text || typing || store.phase !== 'playing') return;
    setInput('');
    setTyping(true);

    try {
      const result = await runTurn({
        scenarioId,
        nodeIndex: store.currentNodeIndex,
        userText: text,
        stays: store.stayCount,
      });

      // 触发打字机动画
      setShowTypewriter(true);

      // 注入 turn
      store.appendTurn({
        nodeIndex: store.currentNodeIndex,
        userText: text,
        scammerReply: result.scammerReply,
        detections: result.detections,
        intent: result.intent,
        nextNodeIndex: result.nextNodeIndex,
        isTerminal: result.isTerminal,
      });

      // 打字机动画结束后切换状态
      const fullLen = result.scammerReply.length;
      typewriterTimerRef.current = setTimeout(() => {
        setTyping(false);
        setShowTypewriter(false);
        if (result.isTerminal) {
          store.finishDrill();
        }
      }, Math.min(3000, fullLen * 40 + 200));
    } catch {
      setTyping(false);
    }
  }, [input, typing, store, scenarioId]);

  if (!scenario) {
    return <div className="p-8 text-center text-neutral-500">场景不存在。</div>;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 flex flex-col h-[calc(100vh-120px)]">
      {/* 顶部：场景标题 + 进度 */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-xs text-neutral-500">
            {blind ? '随机盲抽 · 场景未知' : '正在训练'}
          </div>
          <div className="font-semibold">
            {blind ? '？？？' : scenario.title}
          </div>
        </div>
        <TurnProgress
          currentNodeIndex={store.currentNodeIndex}
          totalNodes={scenario.nodes.length}
        />
      </div>

      {/* 对话区 */}
      <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1">
        {/* 开场白 */}
        {store.turns.length === 0 && (
          <Bubble side="scammer">
            {scenario.opening}
          </Bubble>
        )}

        {store.turns.map(turn => (
          <div key={turn.turnIndex}>
            <Bubble side="user">{turn.userText}</Bubble>
            <Bubble side="scammer">
              {turn.turnIndex === store.turns.length - 1 && showTypewriter && typing ? (
                <Typewriter text={turn.scammerReply} />
              ) : (
                turn.scammerReply
              )}
            </Bubble>
          </div>
        ))}

        {/* 正在输入 */}
        {typing && store.turns.length > 0 && (
          <Bubble side="scammer">
            <span className="inline-flex gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce [animation-delay:.15s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce [animation-delay:.3s]" />
            </span>
          </Bubble>
        )}
      </div>

      {/* 输入区 */}
      <div className="border-t border-border pt-3">
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            rows={2}
            disabled={store.phase !== 'playing'}
            placeholder={typing ? '对方正在输入… 你可以先在心里想好，等一下回车发送' : '输入你的回应… 回车发送（Shift+Enter 换行）'}
            className="flex-1 resize-none rounded-lg border border-input bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <button
            onClick={handleSubmit}
            disabled={!input.trim() || typing || store.phase !== 'playing'}
            className="shrink-0 rounded-lg bg-primary px-4 font-medium text-primary-foreground disabled:opacity-40 disabled:cursor-not-allowed hover:bg-primary-dark transition"
          >
            发送
          </button>
        </div>
        <div className="mt-2 flex items-center gap-4 text-xs text-neutral-500">
          <HelpButton
            onClick={() => setInput(v => v + ' 这听起来像是诈骗吗？我该怎么应对？')}
            disabled={typing || store.phase !== 'playing'}
          />
          <button
            onClick={() => store.finishDrill()}
            disabled={store.phase !== 'playing'}
            className="hover:text-danger disabled:opacity-40"
          >
            结束演练
          </button>
        </div>
      </div>
    </div>
  );
}

function Bubble({ side, children }: { side: 'user' | 'scammer'; children: React.ReactNode }) {
  const isUser = side === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
        isUser
          ? 'bg-primary text-primary-foreground rounded-br-sm'
          : 'bg-neutral-100 text-neutral-900 rounded-bl-sm'
      }`}>
        {children}
      </div>
    </div>
  );
}

function HelpButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="hover:text-warning disabled:opacity-40"
      title="插入求助文本（求助轮不计独立识别率）"
    >
      💡 求助
    </button>
  );
}
