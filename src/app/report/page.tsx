import { ReportClient } from './ReportClient';

export const instant = false;

interface Props {
  searchParams: Promise<{ scenario?: string }>;
}

export default async function ReportPage({ searchParams }: Props) {
  const { scenario } = await searchParams;
  return <ReportClient scenarioId={scenario ?? 'advisor-emergency'} />;
}
