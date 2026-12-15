import { RANDOM_SENTINEL } from '@/lib/randomPick';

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
  // 哨兵值绝不允许写入 URL：随机身份必须在点"开始"时已落定为具体 id
  if (config.personaId && config.personaId !== 'scenario-default' && config.personaId !== RANDOM_SENTINEL) {
    params.set('persona', config.personaId);
  }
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
    // 手敲 ?persona=random 视同未指定：哨兵不是合法画像 id，统一在解析层过滤
    personaId: search.persona && search.persona !== RANDOM_SENTINEL ? search.persona : undefined,
    maxTurns,
  };
}
