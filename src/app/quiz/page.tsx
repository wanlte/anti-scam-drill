import { redirect } from 'next/navigation';
import { QuizClient } from './QuizClient';
import { PageShell } from '@/components/page-shell';

export const instant = false;

interface Props {
  searchParams: Promise<{ phase?: string }>;
}

/** 批次 4：/quiz 只保留前测（P2）。后测与留存测验内嵌在 /scorecard，旧 query 一律重定向。 */
export default async function QuizPage({ searchParams }: Props) {
  const { phase } = await searchParams;
  if (phase === 'post' || phase === 'retention') redirect('/scorecard');
  return (
    <PageShell>
      <QuizClient />
    </PageShell>
  );
}
