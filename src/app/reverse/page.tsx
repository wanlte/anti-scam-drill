import Link from 'next/link';

export default function ReversePage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <div className="text-5xl mb-4">🎭</div>
      <h1 className="text-2xl font-bold mb-3">反转挑战</h1>
      <p className="text-neutral-600 mb-6 leading-relaxed">
        你扮演诈骗分子，选择不同的诱导路径。AI 扮演"普通人"，给你四种反应档位。
        你会看到对方为什么会识破你——但反馈全部是<strong>防守视角</strong>，不会教你"怎么骗"。
      </p>
      <div className="inline-block rounded-lg bg-neutral-100 px-4 py-2 text-xs text-neutral-600 mb-6">
        🔒 功能开发中 · 即将上线
      </div>
      <Link
        href="/scenarios"
        className="inline-block rounded-full bg-primary px-6 py-2 text-primary-foreground font-medium"
      >
        先回去练防守 →
      </Link>
    </div>
  );
}
