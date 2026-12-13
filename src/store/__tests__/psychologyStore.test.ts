import { describe, it, expect, beforeEach } from 'vitest';
import { usePsychologyStore } from '../psychologyStore';

describe('psychologyStore', () => {
  beforeEach(() => {
    // Reset store state before each test
    usePsychologyStore.setState({
      enabled: false,
      psychologyState: null,
      contextMemory: null,
    });
  });

  it('初始状态为 null（未启用）', () => {
    const state = usePsychologyStore.getState();
    expect(state.enabled).toBe(false);
    expect(state.psychologyState).toBeNull();
    expect(state.contextMemory).toBeNull();
  });

  it('setEnabled(true) 启用心理引擎', () => {
    usePsychologyStore.getState().setEnabled(true);
    expect(usePsychologyStore.getState().enabled).toBe(true);
  });

  it('initPsychology 初始化状态（currentStage="contact", turnCount=0）', () => {
    usePsychologyStore.getState().initPsychology();
    const state = usePsychologyStore.getState();
    expect(state.psychologyState).not.toBeNull();
    expect(state.psychologyState!.currentStage).toBe('contact');
    expect(state.psychologyState!.turnCount).toBe(0);
    expect(state.contextMemory).not.toBeNull();
    expect(state.contextMemory!.turnCount).toBe(0);
  });

  it('setPsychologyState 更新状态', () => {
    usePsychologyStore.getState().initPsychology();
    const newState = {
      ...usePsychologyStore.getState().psychologyState!,
      turnCount: 5,
    };
    usePsychologyStore.getState().setPsychologyState(newState);
    expect(usePsychologyStore.getState().psychologyState!.turnCount).toBe(5);
  });

  it('setContextMemory 更新上下文记忆', () => {
    usePsychologyStore.getState().initPsychology();
    const newMemory = {
      lastUserText: '测试文本',
      keyEntities: ['金额'],
      emotionalKeywords: ['担心'],
      turnCount: 3,
    };
    usePsychologyStore.getState().setContextMemory(newMemory);
    const state = usePsychologyStore.getState();
    expect(state.contextMemory!.lastUserText).toBe('测试文本');
    expect(state.contextMemory!.turnCount).toBe(3);
  });

  it('resetPsychology 清空状态', () => {
    usePsychologyStore.getState().initPsychology();
    expect(usePsychologyStore.getState().psychologyState).not.toBeNull();
    usePsychologyStore.getState().resetPsychology();
    const state = usePsychologyStore.getState();
    expect(state.psychologyState).toBeNull();
    expect(state.contextMemory).toBeNull();
  });
});
