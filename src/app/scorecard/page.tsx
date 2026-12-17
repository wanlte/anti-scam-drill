import { ScorecardClient } from './ScorecardClient';
import { PageShell } from '@/components/page-shell';

export const instant = false;

interface Props {
  searchParams: Promise<{ view?: string; scenario?: string }>;
}

/** P5 复盘：三 tab（慢镜头 / 成绩单 / 曲线）同页。 */
export default async function ScorecardPage({ searchParams }: Props) {
  const { view, scenario } = await searchParams;
  const initialView = view === 'delta' || view === 'curve' || view === 'replay' ? view : 'replay';
  return (
    <PageShell>
      <ScorecardClient initialView={initialView} initialScenario={scenario} />
    </PageShell>
  );
}
