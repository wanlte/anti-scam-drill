import { PageShell } from '@/components/page-shell';
import { groupCasesBySignal } from '@/lib/cases/groups';
import { CasesGallery } from './CasesGallery';

export default function CasesPage() {
  const groups = groupCasesBySignal();

  return (
    <PageShell>
      <CasesGallery groups={groups} />
    </PageShell>
  );
}
