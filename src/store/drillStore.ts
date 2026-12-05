import { create } from 'zustand';
import type { DrillSnapshot, DrillState, TurnRecord } from '@/lib/types';
import { computeMetrics } from '@/lib/score/metrics';
import { resetEngine } from '@/lib/engine/turn';

interface DrillStore extends DrillState {
  // 动作
  startDrill: (scenarioId: string, maxTurns?: number) => void;
  appendTurn: (turn: Omit<TurnRecord, 'turnIndex' | 'timestamp'>) => void;
  appendScammerChunk: (chunk: string) => void;
  finishDrill: (isTerminal?: boolean) => void;
  freezeSnapshot: () => void;
  reset: () => void;
}

const initialState: DrillState = {
  phase: 'idle',
  scenarioId: '',
  currentNodeIndex: 0,
  stayCount: 0,
  maxTurns: 0,
  turns: [],
  scammerStream: '',
  metrics: null,
  snapshot: null,
};

function makeSnapshot(state: DrillState): DrillSnapshot {
  return JSON.parse(JSON.stringify({
    scenarioId: state.scenarioId,
    finalNodeIndex: state.currentNodeIndex,
    maxTurns: state.maxTurns,
    turns: state.turns,
    settledAt: Date.now(),
  })) as DrillSnapshot;
}

export const useDrillStore = create<DrillStore>((set, get) => ({
  ...initialState,

  startDrill: (scenarioId, maxTurns = 0) => {
    resetEngine();
    set({
      phase: 'playing',
      scenarioId,
      currentNodeIndex: 0,
      stayCount: 0,
      maxTurns,
      turns: [],
      scammerStream: '',
      metrics: null,
      snapshot: null,
    });
  },

  appendTurn: (partialTurn) => {
    const state = get();
    if (state.phase !== 'playing') return;
    const turn: TurnRecord = {
      ...partialTurn,
      turnIndex: state.turns.length,
      timestamp: Date.now(),
    };
    const nextIndex = partialTurn.nextNodeIndex ?? state.currentNodeIndex;
    // 节点未推进 = 防守停留，计数 +1；推进了则归零
    const stayed = nextIndex === state.currentNodeIndex;
    set({
      turns: [...state.turns, turn],
      currentNodeIndex: nextIndex,
      stayCount: stayed ? state.stayCount + 1 : 0,
      scammerStream: '',
    });
  },

  appendScammerChunk: (chunk) => {
    const state = get();
    set({ scammerStream: state.scammerStream + chunk });
  },

  finishDrill: () => {
    const state = get();
    if (state.phase === 'settled') return;
    const snapshot = makeSnapshot(state);
    const metrics = computeMetrics(snapshot);
    set({ phase: 'settled', snapshot, metrics });
  },

  freezeSnapshot: () => {
    const state = get();
    if (state.phase !== 'playing') return;
    const snapshot = makeSnapshot(state);
    set({ snapshot });
  },

  reset: () => {
    resetEngine();
    set({ ...initialState });
  },
}));
