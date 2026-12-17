'use client';

import Image from 'next/image';
import { useId, useState } from 'react';

export interface ExamCoverProps {
  /** 是否存在与新题库可比的前测基线：true = 已归档 / 可查看态。 */
  opened: boolean;
  onStart: () => void;
  onViewResult: () => void;
  onPractice: () => void;
}

/**
 * 「证物档案」式试卷封面：纯 CSS 背景四层 + 底图氛围层 + 3:4 卷面样张 + 常驻 CTA。
 * 键盘 Enter / Space 均触发；Space 阻止默认滚动。触屏 :active 与键盘 [data-pressed] 同态。
 */
export function ExamCover({ opened, onStart, onViewResult, onPractice }: ExamCoverProps) {
  const [pressed, setPressed] = useState(false);
  const hintId = useId();

  return (
    <section
      className={`exam-cover${opened ? ' exam-cover--opened' : ''}`}
      aria-labelledby="exam-cover-title"
    >
      <span className="exam-cover__atmosphere" aria-hidden />
      <div className="exam-cover__inner">
        <div className="exam-cover__copy">
          <p className="exam-cover__eyebrow">先测一次 · 起点卷</p>
          <h1 id="exam-cover-title" className="exam-cover__title">
            这些话，你能识破几句？
          </h1>
          <p className="exam-cover__lead">
            四段对话看着都像真的。
            <br />
            找出那段风险藏得最深、后果最重的，交卷后看逐题解析。
          </p>
          <p className="exam-cover__meta" aria-label="试卷信息">
            <span className="exam-cover__meta-item">2026 · A卷</span>
            <span className="exam-cover__meta-sep" aria-hidden>·</span>
            <span className="exam-cover__meta-item">10 题 · 满分 30</span>
            <span className="exam-cover__meta-sep" aria-hidden>·</span>
            <span className="exam-cover__meta-item">约 3 分钟</span>
          </p>
          <p className="exam-cover__footnote">答案只在本机计算，不上传。</p>
        </div>

        <div className="exam-cover__file">
          <p className="exam-cover__file-no">{opened ? '已归档 · 可查看' : 'EXHIBIT A / 2026'}</p>
          <button
            type="button"
            className="exam-cover__target"
            data-pressed={pressed || undefined}
            aria-label={opened ? '已归档 · 可查看' : '开始测试'}
            aria-describedby={hintId}
            onClick={opened ? onViewResult : onStart}
            onKeyDown={(event) => {
              if (event.key === ' ' || event.code === 'Space') {
                event.preventDefault(); // Space 不滚动；click 仍由原生 keyup 激活
                setPressed(true);
              }
            }}
            onKeyUp={(event) => {
              if (event.key === ' ' || event.code === 'Space') setPressed(false);
            }}
            onBlur={() => setPressed(false)}
          >
            <span className="exam-cover__frame">
              <span className="exam-cover__corner exam-cover__corner--tl" aria-hidden />
              <span className="exam-cover__corner exam-cover__corner--tr" aria-hidden />
              <span className="exam-cover__corner exam-cover__corner--br" aria-hidden />
              <span className="exam-cover__corner exam-cover__corner--bl" aria-hidden />
              <span className="exam-cover__photo-wrap">
                <Image
                  src="/quiz/exam-sheet.jpg"
                  alt="手写反诈知识摸底测试卷A卷样张，纸上有红色批改勾叉与反诈演练场印章"
                  width={768}
                  height={1024}
                  unoptimized
                  className="exam-cover__photo"
                />
                <span className="exam-cover__vignette" aria-hidden />
                <span className="exam-cover__stamp-glow" aria-hidden />
              </span>
            </span>
            <span className="exam-cover__chip" aria-hidden>
              {opened ? '查看成绩' : '开始测试'}
              <span className="exam-cover__arrow">→</span>
            </span>
          </button>
          {opened && <span className="exam-cover__tag">已开始 · 可查看</span>}
          <p id={hintId} className="exam-cover__hint">
            <span className="exam-cover__dot" aria-hidden />
            {opened ? '点试卷看首次成绩' : '点试卷任意处也能开始'}
          </p>
          <span className="exam-cover__disclaimer">样卷示意 · 非本人成绩</span>
        </div>

        <button type="button" className="exam-cover__secondary" onClick={onPractice}>
          再练一卷（不覆盖首次成绩）
        </button>
      </div>
    </section>
  );
}
