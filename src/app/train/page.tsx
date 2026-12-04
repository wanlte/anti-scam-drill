import { TrainClient } from './TrainClient';
import { RandomAssign } from './RandomAssign';

export const instant = false;

interface Props {
  searchParams: Promise<{ scenario?: string; blind?: string }>;
}

export default async function TrainPage({ searchParams }: Props) {
  const { scenario, blind } = await searchParams;

  // 未指定场景：随机盲抽，不给用户任何提前选择的机会
  if (!scenario) {
    return <RandomAssign />;
  }

  return <TrainClient scenarioId={scenario} blind={blind === '1'} />;
}
