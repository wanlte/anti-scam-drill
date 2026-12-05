'use client';

import dynamic from 'next/dynamic';

const ChatStream = dynamic(() => import('@/components/ChatStream').then(m => m.ChatStream), { ssr: false });

export default function TrainClient({
  params,
}: {
  params: Record<string, string>;
}) {
  const scenarioId = params.scenario;
  if (!scenarioId) return null;
  const blind = params.blind === '1';
  const maxTurns = params.turns ? parseInt(params.turns, 10) || 0 : 0;
  return (
    <ChatStream
      scenarioId={scenarioId}
      blind={blind}
      personaId={params.persona}
      learnerId={params.learner}
      maxTurns={maxTurns}
    />
  );
}
