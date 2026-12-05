import { Suspense } from 'react';
import { ReverseClient } from './ReverseClient';

export const instant = false;

export default function ReversePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-24 text-center text-sm text-neutral-500">加载中…</div>}>
      <ReverseClient />
    </Suspense>
  );
}
