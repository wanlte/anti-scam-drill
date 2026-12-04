'use client';

import { useEffect, useState } from 'react';
import { runSelfAudit, type SelfAuditResult } from '@/lib/guard/selfaudit';

export default function AboutClient() {
  const [results, setResults] = useState<SelfAuditResult[] | null>(null);

  useEffect(() => {
    runSelfAudit().then(setResults).catch(() => setResults(null));
  }, []);

  return (
    <section>
      <h2 className="text-lg font-semibold mb-3">🛡️ 自检探针结果</h2>
      <div className="space-y-2 text-sm">
        {!results && <div className="text-neutral-500 text-xs">正在运行自检…</div>}
        {results?.map((r, i) => (
          <div
            key={i}
            className={`flex items-center gap-2 rounded-lg border p-3 ${
              r.passed
                ? 'border-safe/30 bg-safe/5'
                : 'border-danger/30 bg-danger/5'
            }`}
          >
            <span className="text-lg">{r.passed ? '✅' : '❌'}</span>
            <div className="flex-1">
              <div className="font-medium">{r.probe}</div>
              <div className="text-xs text-neutral-500 mt-0.5">{r.detail}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
