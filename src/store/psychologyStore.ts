import { create } from 'zustand';
import type { PsychologyState, ContextMemory } from '@/lib/psychology/types';
import { createInitialPsychologyState } from '@/lib/psychology/engine';
import { createEmptyMemory } from '@/lib/psychology/contextMemory';
import { loadPsychologyEnabled, savePsychologyEnabled } from '@/lib/psychologySettings';

interface PsychologyStore {
  enabled: boolean;
  psychologyState: PsychologyState | null;
  contextMemory: ContextMemory | null;

  /** 切换引擎开关，同时持久化并保证状态已初始化 */
  setEnabled: (enabled: boolean) => void;
  /** 从 localStorage 恢复开关；开启时一并初始化状态 */
  hydrate: () => void;
  initPsychology: () => void;
  setPsychologyState: (state: PsychologyState) => void;
  setContextMemory: (memory: ContextMemory) => void;
  resetPsychology: () => void;
}

export const usePsychologyStore = create<PsychologyStore>((set, get) => ({
  // 默认开启：首屏即为启用态，避免 hydrate 前 ChatStream 走到半路拿到 null。
  enabled: true,
  psychologyState: createInitialPsychologyState(),
  contextMemory: createEmptyMemory(),

  setEnabled: (enabled) => set(() => {
    const hasState = !!get().psychologyState;
    // 打开开关时若尚无状态，顺手初始化，避免 ChatStream 走到半路用到 null
    if (enabled && !hasState) {
      return {
        enabled: true,
        psychologyState: createInitialPsychologyState(),
        contextMemory: createEmptyMemory(),
      };
    }
    return { enabled };
  }),

  hydrate: () => {
    const enabled = loadPsychologyEnabled();
    if (!enabled) {
      // 用户显式关闭过：同步 store 开关（保留 state，便于重新打开后续跑）
      set({ enabled: false });
      return;
    }
    set({
      enabled: true,
      psychologyState: get().psychologyState ?? createInitialPsychologyState(),
      contextMemory: get().contextMemory ?? createEmptyMemory(),
    });
  },

  initPsychology: () => set({
    psychologyState: createInitialPsychologyState(),
    contextMemory: createEmptyMemory(),
  }),

  setPsychologyState: (psychologyState) => set({ psychologyState }),

  setContextMemory: (contextMemory) => set({ contextMemory }),

  resetPsychology: () => set({
    psychologyState: null,
    contextMemory: null,
  }),
}));

/** 与 store 联动的开关写入（供 UI 调用，避免 UI 直接依赖 storage 模块） */
export function setPsychologyEnabledPersisted(enabled: boolean): void {
  savePsychologyEnabled(enabled);
  usePsychologyStore.getState().setEnabled(enabled);
}
