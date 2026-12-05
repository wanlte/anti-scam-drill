export type DrillMode = 'random-blind' | 'random-visible' | 'fixed';

export interface DrillStartConfig {
  mode: DrillMode;
  /** 随机模式下表示已抽中的场景；固定模式下为用户选择的场景 */
  scenarioId?: string;
  learnerId: string;
  personaId: string;
  maxTurns: number;
}

export interface ParsedDrillStart {
  scenarioId?: string;
  blind: boolean;
  direct: boolean;
  learnerId?: string;
  personaId?: string;
  maxTurns: number;
}

export function buildDrillUrl(config: DrillStartConfig): string {
  const params = new URLSearchParams();
  if (config.scenarioId) params.set('scenario', config.scenarioId);
  if (config.mode === 'random-blind') params.set('blind', '1');
  params.set('start', '1');
  if (config.learnerId) params.set('learner', config.learnerId);
  if (config.personaId && config.personaId !== 'scenario-default') params.set('persona', config.personaId);
  if (config.maxTurns > 0) params.set('turns', String(config.maxTurns));
  return `/train?${params.toString()}`;
}

export function parseDrillStart(search: {
  scenario?: string;
  blind?: string;
  persona?: string;
  learner?: string;
  turns?: string;
  start?: string;
}): ParsedDrillStart {
  const maxTurns = search.turns ? Math.max(0, parseInt(search.turns, 10) || 0) : 0;
  return {
    scenarioId: search.scenario || undefined,
    blind: search.blind === '1',
    direct: search.start === '1',
    learnerId: search.learner || undefined,
    personaId: search.persona || undefined,
    maxTurns,
  };
}
