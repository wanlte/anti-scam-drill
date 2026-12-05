import { redirect } from 'next/navigation';
import TrainPageInner from './TrainPageInner';

/**
 * 演练入口：
 * - 不带 query → 重定向到一个稳定 URL
 * - 带 scenario 但不带 start → 先显示开始前配置页
 * - 带 scenario + start → 直接进入对话（保留旧报告的“重练”链接）
 */
export default async function TrainPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = searchParams ? await searchParams : {};
  const params: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (Array.isArray(v)) params[k] = v[0];
    else if (typeof v === 'string') params[k] = v;
  }

  if (!params.scenario) {
    const qs = new URLSearchParams();
    qs.set('scenario', 'advisor-emergency');
    qs.set('blind', '1');
    redirect(`/train?${qs.toString()}`);
  }

  return <TrainPageInner params={params} />;
}
