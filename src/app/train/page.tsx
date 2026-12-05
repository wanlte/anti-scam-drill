import { TrainClient } from './TrainClient';
import { RandomAssign } from './RandomAssign';

export const instant = false;

interface Props {
  searchParams: Promise<{ scenario?: string; blind?: string; persona?: string }>;
}

export default async function TrainPage({ searchParams }: Props) {
  const { scenario, blind, persona } = await searchParams;

  // 未指定场景：随机盲抽，不给用户任何提前选择的机会
  if (!scenario) {
    return <RandomAssign personaId={persona} />;
  }

  return <TrainClient scenarioId={scenario} blind={blind === '1'} personaId={persona} />;
}
