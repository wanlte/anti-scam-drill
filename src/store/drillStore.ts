import { create } from 'zustand';
import type { DrillSnapshot, DrillState, TurnRecord, PsychologySnapshot } from '@/lib/types';
import { computeMetrics } from '@/lib/score/metrics';
import { resetEngine } from '@/lib/engine/turn';

interface DrillStore extends DrillState {
  startDrill: (
    scenarioId: string,
    maxTurns?: number,
    opts?: { blind?: boolean; personaId?: string; learnerId?: string },
  ) => void;
  appendTurn: (turn: Omit<TurnRecord, 'turnIndex' | 'timestamp'>) => void;
  appendScammerChunk: (chunk: string) => void;
  /**
   * 结束演练并冻结快照。
   * 心理引擎开启时把心理轨迹一并冻结进快照，报告页才能还原心理时间线；
   * 未开启则不写该字段，旧读取方（含历史记录）行为不变。
   */
  finishDrill: (psychology?: PsychologySnapshot) => void;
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

function makeSnapshot(state: DrillState, psychology?: PsychologySnapshot): DrillSnapshot {
  const snapshot: DrillSnapshot = {
    scenarioId: state.scenarioId,
    finalNodeIndex: state.currentNodeIndex,
    maxTurns: state.maxTurns,
    turns: state.turns,
    settledAt: Date.now(),
    learnerId: state.learnerId,
    scammerPersonaId: state.personaId,
    blind: state.blind,
  };
  // 深拷贝后再挂心理轨迹：turns 里的对象来自 store，直接序列化会与 store 共享引用
  const cloned = JSON.parse(JSON.stringify(snapshot)) as DrillSnapshot;
  if (psychology) {
    cloned.psychology = JSON.parse(JSON.stringify(psychology)) as PsychologySnapshot;
  }
  return cloned;
}

export const useDrillStore = create<DrillStore>((set, get) => ({
  ...initialState,

  startDrill: (scenarioId, maxTurns = 0, opts) => {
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
      blind: opts?.blind,
      personaId: opts?.personaId,
      learnerId: opts?.learnerId,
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

  finishDrill: (psychology) => {
    const state = get();
    if (state.phase === 'settled') return;
    const snapshot = makeSnapshot(state, psychology);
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
