import { Suspense } from 'react';
import { ReverseClient } from './ReverseClient';

export const instant = false;

export default function ReversePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 text-center">
          <p className="text-[13px] text-muted-foreground">正在摊开案卷…</p>
        </div>
      }
    >
      <ReverseClient />
    </Suspense>
  );
}
