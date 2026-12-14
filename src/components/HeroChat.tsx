/**
 * 首屏右侧的静态对话示意。
 *
 * 为什么要有它：这一版首页是左对齐的编辑式排版，1440px 下右侧会空出
 * 大片留白。空着不是"高级"，是没说完话。产品的核心形态就是"手机里的
 * 一段诈骗对话"，那么在首屏直接露出这段对话，比任何文案都更快说明这是什么。
 *
 * 刻意不做的事：
 * - 不标注哪句是诈骗信号。首页是入口，不是考卷；标了就剧透了演练的价值。
 * - 不显示"第几阶段""风险指数"。真实对话里没有这些东西。
 * - 不用项目的墨色/朱砂来画气泡。微信的绿是介质指纹，改了就不像微信了。
 *
 * 纯展示，无交互，因此不需要 'use client'。
 */
export function HeroChat() {
  return (
    <div className="relative select-none" aria-hidden>
      {/* 手机外框。1.5px 墨线 + 内层高光，靠边框而不是阴影立起来——
          与整站的"印刷品"语言一致。 */}
      <div className="relative mx-auto w-[292px] rounded-[38px] border-[1.5px] border-neutral-300/70 bg-[#f2f1ed] p-[9px] shadow-[0_24px_60px_-28px_rgba(40,30,15,0.28)]">
        <div className="overflow-hidden rounded-[30px] bg-[#ededed]">
          {/* 状态栏。用小字和信号图标，只为"这是一台手机"的可信度服务 */}
          <div className="flex items-center justify-between px-5 pb-1 pt-2.5 text-[10px] font-medium text-[#1a1a1a]">
            <span className="tabular">21:47</span>
            <div className="flex items-center gap-1">
              {/* 信号格 */}
              <span className="flex items-end gap-[1.5px]">
                <i className="block h-[3px] w-[2px] rounded-[1px] bg-[#1a1a1a]" />
                <i className="block h-[5px] w-[2px] rounded-[1px] bg-[#1a1a1a]" />
                <i className="block h-[7px] w-[2px] rounded-[1px] bg-[#1a1a1a]" />
                <i className="block h-[9px] w-[2px] rounded-[1px] bg-[#1a1a1a]/30" />
              </span>
              {/* 电量 */}
              <span className="ml-0.5 flex h-[9px] w-[16px] items-center rounded-[2.5px] border border-[#1a1a1a]/40 p-[1.5px]">
                <i className="block h-full w-3/4 rounded-[1px] bg-[#1a1a1a]" />
              </span>
            </div>
          </div>

          {/* 会话顶栏：返回 + 昵称 + 更多。三个元素齐了就像微信了 */}
          <div className="flex items-center gap-2 border-b border-black/[0.06] px-3 pb-2 pt-1 text-[#1a1a1a]">
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-none stroke-current stroke-2">
              <path d="M15 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="min-w-0 flex-1 text-center">
              <div className="truncate text-[13px] font-medium leading-tight">教务处 · 王老师</div>
            </div>
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current">
              <circle cx="5" cy="12" r="1.6" />
              <circle cx="12" cy="12" r="1.6" />
              <circle cx="19" cy="12" r="1.6" />
            </svg>
          </div>

          {/* 对话区。时间戳居中，之后三条消息。
              真实感来自细节：气泡圆角 4px（微信就是 4px，不是 18px）、
              用户气泡是 #95ec69、对方头像是灰底方块。 */}
          <div className="space-y-2.5 px-3 pb-8 pt-3">
            <div className="text-center text-[10px] text-[#b2b2b2]">今天 21:43</div>

            {/* 对方第一条 */}
            <div className="flex gap-2">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] bg-[#d8d8d8] text-[10px] font-medium text-[#6b6b6b]">
                王
              </div>
              <div className="max-w-[196px] rounded-[4px] bg-white px-2.5 py-1.5 text-[12.5px] leading-[1.6] text-[#191919]">
                同学你好，我是教务处的王老师
              </div>
            </div>

            {/* 对方第二条 */}
            <div className="flex gap-2">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] bg-[#d8d8d8] text-[10px] font-medium text-[#6b6b6b]">
                王
              </div>
              <div className="max-w-[196px] rounded-[4px] bg-white px-2.5 py-1.5 text-[12.5px] leading-[1.6] text-[#191919]">
                你这个学期的助学金名额有点问题，需要现在确认一下
              </div>
            </div>

            {/* 我方回复 */}
            <div className="flex justify-end">
              <div className="max-w-[180px] rounded-[4px] bg-[#95ec69] px-2.5 py-1.5 text-[12.5px] leading-[1.6] text-[#191919]">
                什么问题？
              </div>
            </div>

            {/* 对方第三条：这条是把人从官方渠道拽走的那一句 */}
            <div className="flex gap-2">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] bg-[#d8d8d8] text-[10px] font-medium text-[#6b6b6b]">
                王
              </div>
              <div className="max-w-[196px] rounded-[4px] bg-white px-2.5 py-1.5 text-[12.5px] leading-[1.6] text-[#191919]">
                这边不方便说，你加我这个微信，我发材料给你看
              </div>
            </div>

            {/* 输入中指示：让这段对话看起来"还没结束"，比静态截图更活 */}
            <div className="flex gap-2">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] bg-[#d8d8d8] text-[10px] font-medium text-[#6b6b6b]">
                王
              </div>
              <div className="flex items-center gap-1 rounded-[4px] bg-white px-3 py-2.5">
                <i className="h-1.5 w-1.5 animate-[blink_1.2s_ease-in-out_infinite] rounded-full bg-[#b2b2b2]" />
                <i className="h-1.5 w-1.5 animate-[blink_1.2s_ease-in-out_0.2s_infinite] rounded-full bg-[#b2b2b2]" />
                <i className="h-1.5 w-1.5 animate-[blink_1.2s_ease-in-out_0.4s_infinite] rounded-full bg-[#b2b2b2]" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 右下角手写批注：一句话点破，但不用红色标注气泡——
          标注气泡会变成"找错题"，破坏"这就是一段真实记录"的错觉。 */}
      <div className="mt-5 text-center">
        <span className="text-[11px] tracking-wide text-muted-foreground">
          这段对话没有任何一句是脏话，也没有一个链接。
        </span>
      </div>
    </div>
  );
}
