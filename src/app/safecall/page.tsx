import { PageShell } from '@/components/page-shell';
import { SafecallClient } from './SafecallClient';
import './safecall-cards.css';

export const instant = false;

/** 求助页：首屏只留两个入口，点击「我可能被骗了」后在同页进入逐步引导。 */
export default function SafecallPage() {
  return (
    <PageShell>
      <SafecallClient />
    </PageShell>
  );
}
