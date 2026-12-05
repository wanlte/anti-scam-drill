import { TrainClient } from './TrainClient';
import { RandomAssign } from './RandomAssign';

export const instant = false;

interface Props {
  searchParams: Promise<{ scenario?: string; blind?: string; persona?: string; turns?: string }>;
}

export default async function TrainPage({ searchParams }: Props) {
  const { scenario, blind, persona, turns } = await searchParams;
  const maxTurns = turns ? Math.max(0, parseInt(turns, 10) || 0) : 0;

  // 未指定场景：随机盲抽，不给用户任何提前选择的机会
  if (!scenario) {
    return <RandomAssign personaId={persona} maxTurns={maxTurns} />;
  }

  return <TrainClient scenarioId={scenario} blind={blind === '1'} personaId={persona} maxTurns={maxTurns} />;
}
