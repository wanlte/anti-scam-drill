'use client';

import { ChatStream } from '@/components/ChatStream';

export function TrainClient({
  scenarioId,
  blind,
  personaId,
  maxTurns,
}: {
  scenarioId: string;
  blind?: boolean;
  personaId?: string;
  maxTurns?: number;
}) {
  return <ChatStream scenarioId={scenarioId} blind={blind} personaId={personaId} maxTurns={maxTurns} />;
}
