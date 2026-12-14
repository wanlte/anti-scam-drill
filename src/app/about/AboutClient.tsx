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
      <div className="border-b border-border pb-3">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-[10.5px] tracking-[0.14em] text-neutral-300">06</span>
          <span className="type-eyebrow">上线前自检</span>
        </div>
        <h2 className="type-title mt-2">红线条目探针</h2>
      </div>
      <p className="mt-4 max-w-[68ch] text-[13.5px] leading-[1.85] text-muted-foreground">
        下面这些探针在每次打开本页时会在你的浏览器里跑一遍，检查生成模板里是否存在可迁移的操作细节、是否出现「怎么骗得更狠」的表述。全部在本地执行，不上传。
      </p>

      {/* 逐条探针：分隔线 + 朱砂/青瓷状态字，不用 ✅❌ emoji 和彩色卡片 */}
      {!results && (
        <p className="mt-4 font-mono text-[10.5px] tracking-wide text-neutral-500">正在运行自检…</p>
      )}

      {results && (
        <div className="mt-4 border-t border-border">
          {results.map((r, i) => (
            <div key={i} className="flex items-start gap-3 border-b border-border py-3">
              <span className="mt-0.5 shrink-0 font-mono text-[10.5px] tracking-wider text-neutral-300">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <span className="text-[13.5px] font-medium text-foreground">{r.probe}</span>
                  <span
                    className={`rounded-tag px-1.5 py-px font-mono text-[10px] tracking-wide ${
                      r.passed ? 'bg-safe-soft text-safe' : 'bg-danger-soft text-danger'
                    }`}
                  >
                    {r.passed ? '通过' : '未通过'}
                  </span>
                </div>
                <p className="mt-1 text-[12.5px] leading-[1.8] text-muted-foreground">{r.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
