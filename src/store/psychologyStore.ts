import { create } from 'zustand';
import type { PsychologyState, ContextMemory } from '@/lib/psychology/types';
import { createInitialPsychologyState } from '@/lib/psychology/engine';
import { createEmptyMemory } from '@/lib/psychology/contextMemory';

interface PsychologyStore {
  enabled: boolean;
  psychologyState: PsychologyState | null;
  contextMemory: ContextMemory | null;

  setEnabled: (enabled: boolean) => void;
  initPsychology: () => void;
  setPsychologyState: (state: PsychologyState) => void;
  setContextMemory: (memory: ContextMemory) => void;
  resetPsychology: () => void;
}

export const usePsychologyStore = create<PsychologyStore>((set) => ({
  enabled: false,
  psychologyState: null,
  contextMemory: null,

  setEnabled: (enabled) => set({ enabled }),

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
