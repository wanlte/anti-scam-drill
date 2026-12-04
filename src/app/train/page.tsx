import { TrainClient } from './TrainClient';

export const instant = false;

interface Props {
  searchParams: Promise<{ scenario?: string }>;
}

export default async function TrainPage({ searchParams }: Props) {
  const { scenario } = await searchParams;
  return <TrainClient scenarioId={scenario ?? 'advisor-emergency'} />;
}
