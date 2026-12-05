'use client';

import { ChatStream } from '@/components/ChatStream';

export function TrainClient({ scenarioId, blind, personaId }: { scenarioId: string; blind?: boolean; personaId?: string }) {
  return <ChatStream scenarioId={scenarioId} blind={blind} personaId={personaId} />;
}
