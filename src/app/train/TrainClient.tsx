'use client';

import { ChatStream } from '@/components/ChatStream';

export function TrainClient({ scenarioId }: { scenarioId: string }) {
  return <ChatStream scenarioId={scenarioId} />;
}
