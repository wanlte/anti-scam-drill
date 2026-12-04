export default function AboutPage() {
  return (
    <main className="min-h-screen max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">关于这个演练场</h1>
      <p className="text-neutral-600 mb-3">
        这是一个用 AI 扮演诈骗分子的多轮对抗式训练器。
        演练过程中我们不提前提醒你哪句话在骗你——
        因为真实的遭遇里没有人会站在旁边给你划重点。
      </p>

      <h2 className="text-lg font-semibold mt-6 mb-2">安全声明</h2>
      <p className="text-neutral-600 mb-2">
        所有演练内容基于公开通报的诱导模式自行创作，
        不包含任何可迁移的诈骗操作细节。
        我们训练的是"识别信号"，不是"如何骗人"。
      </p>

      <h2 className="text-lg font-semibold mt-6 mb-2">数据与隐私</h2>
      <p className="text-neutral-600">
        演练记录只保存在你当前浏览器的本地存储里，
        不会上传到任何服务器，也不会被任何第三方 SDK 分析。
        清缓存或换设备时历史记录会消失——这是我们刻意的设计。
      </p>
    </main>
  );
}
