import { QuizClient } from './QuizClient';
import type { QuizPhase } from '@/lib/types';

export const instant = false;

interface Props {
  searchParams: Promise<{ phase?: string }>;
}

export default async function QuizPage({ searchParams }: Props) {
  const { phase } = await searchParams;
  const valid: QuizPhase = phase === 'post' || phase === 'retention' ? phase : 'pre';
  return <QuizClient phase={valid} />;
}
