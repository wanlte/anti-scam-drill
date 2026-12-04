'use client';

import { ChatStream } from '@/components/ChatStream';

export function TrainClient({ scenarioId, blind }: { scenarioId: string; blind?: boolean }) {
  return <ChatStream scenarioId={scenarioId} blind={blind} />;
}
