'use client';

import type { ImageAsset } from '@/lib/phone/types';

/**
 * 骗子发来的"证据"图片，全部用 SVG 现场绘制。
 *
 * 为什么不用位图：这类截图是骗局成立的关键道具——受害者相信的不是对方的话，
 * 而是"转账成功""警官证""别人都赚到了"这些看起来客观的凭据。
 * SVG 可以保证字体、配色、圆角跟界面同一套语言，缩放到任何尺寸都不糊；
 * 而随便找的位图会立刻暴露"这是素材图"，反而削弱真实感。
 *
 * 另一条原则：这里绝不使用项目主色 #2456d6。
 * 银行红、公安深蓝、平台橙是真实 App 的品牌色，用了 SaaS 蓝就变成"我们的产品界面"。
 */

export interface AssetProps {
  className?: string;
}

const BLOCK = 'block h-auto w-full';

/* ───────────────────────── 伪造转账成功截图 ───────────────────────── */

/**
 * 银行 App 的转账回单。选红色系（工行/建行/招行红）而不是蓝：
 * 国内银行 App 的"转账成功"页几乎都是红金配色，红色同时承担"钱已出去"的告警意味。
 */
export function TransferReceipt({ className = '' }: AssetProps) {
  return (
    <svg
      viewBox="0 0 300 420"
      className={`${BLOCK} ${className}`}
      role="img"
      aria-label="转账成功回单"
      style={{ fontFamily: 'inherit' }}
    >
      <defs>
        <linearGradient id="tr-head" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c4161c" />
          <stop offset="100%" stopColor="#8f0f14" />
        </linearGradient>
      </defs>

      <rect width="300" height="420" rx="4" fill="#f4f4f6" />

      {/* 顶部银行条：真实回单一定有品牌条，否则像自制图片 */}
      <rect width="300" height="64" rx="4" fill="url(#tr-head)" />
      <rect y="56" width="300" height="8" fill="url(#tr-head)" />
      <circle cx="26" cy="32" r="9" fill="#fff" opacity="0.92" />
      <path d="M26 26v12M20 32h12" stroke="#c4161c" strokeWidth="2.2" strokeLinecap="round" />
      <text x="44" y="28" fill="#fff" fontSize="12" fontWeight="600" letterSpacing="0.5">
        中国工商银行
      </text>
      <text x="44" y="43" fill="#ffd9da" fontSize="8.5">
        ICBC · 手机银行
      </text>

      {/* 成功状态：绿色对勾 + 大字金额，是这张图的信息核心 */}
      <circle cx="150" cy="108" r="22" fill="#e8f6ee" />
      <path
        d="M140 108l7 7 14-15"
        stroke="#1f9d55"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <text x="150" y="152" textAnchor="middle" fill="#1c1c1e" fontSize="13" fontWeight="600">
        转账成功
      </text>
      <text x="150" y="192" textAnchor="middle" fill="#1c1c1e" fontSize="30" fontWeight="700">
        ¥5,000.00
      </text>

      {/* 明细区 */}
      <rect x="16" y="212" width="268" height="150" rx="4" fill="#fff" />
      {[
        ['收款人', '陈*华'],
        ['收款账户', '6222 **** **** 8837'],
        ['转账时间', '2026-12-13 21:14:07'],
        ['交易流水号', '20261213211407883912'],
      ].map(([k, v], i) => (
        <g key={k}>
          <text x="32" y={240 + i * 34} fill="#8a8a8e" fontSize="10.5">
            {k}
          </text>
          <text x="268" y={240 + i * 34} textAnchor="end" fill="#1c1c1e" fontSize="10.5">
            {v}
          </text>
          <line x1="32" y1={248 + i * 34} x2="268" y2={248 + i * 34} stroke="#f0f0f2" strokeWidth="1" />
        </g>
      ))}

      {/* 底部：这种"电子回单仅供参考"的灰字是真实回单的标志，也是骗局最讽刺的地方 */}
      <text x="150" y="386" textAnchor="middle" fill="#a8a8ae" fontSize="8.5">
        本回单为电子凭证，如需盖章请至网点办理
      </text>
      <text x="150" y="400" textAnchor="middle" fill="#c4c4ca" fontSize="8">
        中国工商银行电子回单专用章（模拟）
      </text>
    </svg>
  );
}

/* ───────────────────────── 伪造警官证 ───────────────────────── */

/**
 * 警官证。深藏蓝底 + 金色警徽，是因为现实中警察证的视觉记忆点就是这两样；
 * 一旦换成浅色或蓝色，用户会下意识觉得"不对劲"，反倒帮他识破了骗局——
 * 而训练里我们希望它足够真。
 */
export function PoliceBadge({ className = '' }: AssetProps) {
  return (
    <svg
      viewBox="0 0 300 200"
      className={`${BLOCK} ${className}`}
      role="img"
      aria-label="警官证"
      style={{ fontFamily: 'inherit' }}
    >
      <defs>
        <linearGradient id="pb-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#16305c" />
          <stop offset="100%" stopColor="#0b1c38" />
        </linearGradient>
      </defs>

      <rect width="300" height="200" rx="5" fill="url(#pb-bg)" />
      {/* 证件的水波纹底纹，纯装饰但很能骗过眼睛 */}
      <g opacity="0.07" stroke="#fff" strokeWidth="1" fill="none">
        {Array.from({ length: 6 }).map((_, i) => (
          <circle key={i} cx="150" cy="200" r={40 + i * 26} />
        ))}
      </g>

      {/* 警徽：五角星 + 齿轮环 + 飘带，近似而不是精确复刻 */}
      <g transform="translate(62 44)">
        <circle r="24" fill="none" stroke="#d8b45a" strokeWidth="1.6" />
        <circle r="19" fill="none" stroke="#d8b45a" strokeWidth="0.8" opacity="0.6" />
        <path
          d="M0 -15l4.3 9.2 10.1 1.4-7.4 7 1.8 10-8.8-4.9-8.8 4.9 1.8-10-7.4-7 10.1-1.4z"
          fill="#d8b45a"
        />
        <path d="M-14 14h28l-3 5h-22z" fill="#d8b45a" opacity="0.85" />
      </g>

      <text x="62" y="86" textAnchor="middle" fill="#d8b45a" fontSize="7" letterSpacing="0.4">
        中华人民共和国
      </text>
      <text x="62" y="96" textAnchor="middle" fill="#d8b45a" fontSize="7" letterSpacing="0.4">
        人民警察证
      </text>

      <text x="124" y="50" fill="#e8edf7" fontSize="13" fontWeight="600" letterSpacing="1">
        XX市公安局
      </text>
      <text x="124" y="66" fill="#a9b8d4" fontSize="8" letterSpacing="0.5">
        刑侦支队 · 反诈中心
      </text>

      {[
        ['姓　名', '陈建国'],
        ['警　号', '038612'],
        ['职　务', '一级警督'],
        ['有效期', '2024.03—2029.03'],
      ].map(([k, v], i) => (
        <g key={k}>
          <text x="124" y={88 + i * 19} fill="#8fa0bd" fontSize="8">
            {k}
          </text>
          <text x="170" y={88 + i * 19} fill="#e8edf7" fontSize="8.5" fontWeight="500">
            {v}
          </text>
        </g>
      ))}

      {/* 证件照位：留一块浅灰而不是画人，画人脸会立刻显得假 */}
      <rect x="236" y="40" width="46" height="58" rx="3" fill="#2a3f63" stroke="#3d5478" />
      <circle cx="259" cy="62" r="10" fill="#43597e" />
      <path d="M243 98c0-9 7.2-16 16-16s16 7 16 16z" fill="#43597e" />

      <rect y="176" width="300" height="24" rx="0" fill="#0a1830" opacity="0.75" />
      <text x="150" y="192" textAnchor="middle" fill="#7d8fab" fontSize="8.5" letterSpacing="2">
        公 安 机 关 证 件 · 严 禁 转 借
      </text>
    </svg>
  );
}

/* ───────────────────────── 伪造工牌 ───────────────────────── */

/** 平台工牌。橙色是电商/金融平台的通用品牌色（京东红、美团黄、支付宝蓝除外），比蓝色更"商业" */
export function StaffCard({ className = '' }: AssetProps) {
  return (
    <svg
      viewBox="0 0 300 190"
      className={`${BLOCK} ${className}`}
      role="img"
      aria-label="平台员工工牌"
      style={{ fontFamily: 'inherit' }}
    >
      <rect width="300" height="190" rx="6" fill="#ffffff" />
      <rect width="300" height="46" rx="6" fill="#ff6a00" />
      <rect y="40" width="300" height="6" fill="#ff6a00" />
      <circle cx="30" cy="23" r="11" fill="#fff" />
      <text x="30" y="27.5" textAnchor="middle" fill="#ff6a00" fontSize="12" fontWeight="700">
        优
      </text>
      <text x="50" y="20" fill="#fff" fontSize="11.5" fontWeight="600">
        优信金融 · 客户服务部
      </text>
      <text x="50" y="34" fill="#ffe0c7" fontSize="8.5">
        YOUXIN FINANCE SERVICE CENTER
      </text>

      <rect x="22" y="66" width="62" height="76" rx="4" fill="#f4f5f7" stroke="#e6e7eb" />
      <circle cx="53" cy="92" r="13" fill="#d5d7dd" />
      <path d="M34 138c0-10.5 8.5-19 19-19s19 8.5 19 19z" fill="#d5d7dd" />

      <text x="100" y="82" fill="#1c1c1e" fontSize="14" fontWeight="600">
        李思远
      </text>
      <text x="100" y="100" fill="#8a8a8e" fontSize="9">
        工号  YX-204819
      </text>
      <text x="100" y="116" fill="#8a8a8e" fontSize="9">
        岗位  信贷风控专员
      </text>
      <text x="100" y="132" fill="#8a8a8e" fontSize="9">
        有效期  2026.01 — 2026.12
      </text>

      {/* 工牌二维码：只画结构不画数据，反正没人会去扫 */}
      <g transform="translate(244 88)">
        {Array.from({ length: 5 }).map((_, r) =>
          Array.from({ length: 5 }).map((__, c) =>
            (r * 5 + c * 3) % 4 < 2 ? (
              <rect key={`${r}-${c}`} x={c * 4} y={r * 4} width="3.4" height="3.4" fill="#2b2b2e" />
            ) : null,
          ),
        )}
      </g>

      <line x1="22" y1="158" x2="278" y2="158" stroke="#f0f0f2" />
      <text x="150" y="175" textAnchor="middle" fill="#b0b0b6" fontSize="8">
        本证件仅限内部使用 · 扫码可验真伪
      </text>
    </svg>
  );
}

/* ───────────────────────── 伪造收益曲线 ───────────────────────── */

/**
 * 收益曲线。深色行情 App 底 + 一路上扬的绿线：绿色在金融语境里等于"涨"，
 * 而"只涨不跌"的曲线本身就是骗局——真实投资没有这种形状。
 * 最后那个 +38.62% 的红色数字是故意留的破绽：真实平台极少同时用绿涨红涨。
 */
export function ProfitChart({ className = '' }: AssetProps) {
  const pts = [118, 112, 116, 104, 98, 101, 88, 82, 74, 78, 62, 52, 44, 38, 30, 24];
  const w = 288;
  const left = 6;
  const step = w / (pts.length - 1);
  const line = pts.map((y, i) => `${i === 0 ? 'M' : 'L'}${left + i * step} ${y}`).join(' ');
  const area = `${line} L${left + w} 140 L${left} 140 Z`;

  return (
    <svg
      viewBox="0 0 300 200"
      className={`${BLOCK} ${className}`}
      role="img"
      aria-label="收益曲线"
      style={{ fontFamily: 'inherit' }}
    >
      <defs>
        <linearGradient id="pc-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#16c784" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#16c784" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="300" height="200" rx="5" fill="#131a24" />

      <text x="16" y="26" fill="#7d8798" fontSize="9">
        我的收益
      </text>
      <text x="16" y="60" fill="#ffffff" fontSize="26" fontWeight="700">
        ¥ 38,620.00
      </text>
      <rect x="16" y="70" width="62" height="18" rx="3" fill="#16342b" />
      <text x="24" y="83" fill="#16c784" fontSize="10.5" fontWeight="600">
        +38.62%
      </text>
      <text x="86" y="83" fill="#7d8798" fontSize="9">
        近 7 日
      </text>

      {/* 网格线压到极淡，行情 App 都这样，重点是折线 */}
      <g stroke="#222c3a" strokeWidth="1">
        {[72, 96, 120].map((y) => (
          <line key={y} x1="8" y1={y} x2="292" y2={y} />
        ))}
      </g>

      <path d={area} fill="url(#pc-fill)" />
      <path d={line} fill="none" stroke="#16c784" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={left + w} cy={24} r="3.4" fill="#16c784" />
      <circle cx={left + w} cy={24} r="7" fill="#16c784" opacity="0.22" />

      <g fill="#5b6676" fontSize="8">
        <text x="10" y="158">12-06</text>
        <text x="76" y="158">12-08</text>
        <text x="142" y="158">12-10</text>
        <text x="208" y="158">12-12</text>
        <text x="272" y="158" textAnchor="end">12-13</text>
      </g>
      <text x="150" y="182" textAnchor="middle" fill="#3f4a59" fontSize="8">
        数据由策略模型实时结算，历史收益不代表未来表现
      </text>
    </svg>
  );
}

/* ───────────────────────── 伪造订单详情 ───────────────────────── */

/** 订单详情。淘宝/拼多多式的橙红提示条 + 大额商品，用来解释"为什么你要先付款" */
export function OrderDetail({ className = '' }: AssetProps) {
  return (
    <svg
      viewBox="0 0 300 240"
      className={`${BLOCK} ${className}`}
      role="img"
      aria-label="订单详情"
      style={{ fontFamily: 'inherit' }}
    >
      <rect width="300" height="240" rx="5" fill="#f5f5f7" />

      <rect width="300" height="44" rx="5" fill="#ff5000" />
      <rect y="38" width="300" height="6" fill="#ff5000" />
      <text x="16" y="28" fill="#fff" fontSize="12" fontWeight="600">
        订单详情
      </text>
      <text x="284" y="28" textAnchor="end" fill="#ffd8c2" fontSize="9">
        待发货
      </text>

      <rect x="12" y="56" width="276" height="72" rx="4" fill="#fff" />
      <rect x="24" y="68" width="48" height="48" rx="3" fill="#eceef1" />
      <path d="M34 108l12-14 8 9 6-6 8 11z" fill="#d4d7dc" />
      <text x="84" y="80" fill="#1c1c1e" fontSize="10.5" fontWeight="500">
        戴尔 XPS 15 笔记本电脑 32G
      </text>
      <text x="84" y="96" fill="#8a8a8e" fontSize="9">
        规格：i7 / 1TB / 深空灰
      </text>
      <text x="84" y="112" fill="#ff5000" fontSize="10" fontWeight="600">
        ¥ 8,899.00
      </text>
      <text x="272" y="112" textAnchor="end" fill="#8a8a8e" fontSize="9">
        ×1
      </text>

      <rect x="12" y="136" width="276" height="86" rx="4" fill="#fff" />
      {[
        ['订单编号', '3829104482719'],
        ['下单时间', '2026-12-13 20:41'],
        ['支付方式', '银行卡尾号 8837'],
        ['实付款', '¥ 8,899.00'],
      ].map(([k, v], i) => (
        <g key={k}>
          <text x="24" y={158 + i * 18} fill="#8a8a8e" fontSize="9">
            {k}
          </text>
          <text
            x="276"
            y={158 + i * 18}
            textAnchor="end"
            fill={k === '实付款' ? '#ff5000' : '#1c1c1e'}
            fontSize={k === '实付款' ? '10.5' : '9'}
            fontWeight={k === '实付款' ? '600' : '400'}
          >
            {v}
          </text>
        </g>
      ))}

      <rect x="12" y="230" width="276" height="1" fill="#e6e7eb" />
      <text x="150" y="238" textAnchor="middle" fill="#b0b0b6" fontSize="7.5">
        如有疑问请联系卖家客服
      </text>
    </svg>
  );
}

/* ───────────────────────── 伪二维码 ───────────────────────── */

/**
 * 二维码矩阵。用固定种子生成，保证每次渲染一致（否则 hydration 会报错），
 * 也不需要真能扫——真能扫反而危险，等于给用户一个可点进去的入口。
 */
function qrCells() {
  const cells: { x: number; y: number }[] = [];
  let seed = 20261213;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const inFinder = (x: number, y: number) =>
    (x < 8 && y < 8) || (x > 20 && y < 8) || (x < 8 && y > 20);
  for (let y = 0; y < 29; y += 1) {
    for (let x = 0; x < 29; x += 1) {
      if (inFinder(x, y)) continue;
      if (rnd() > 0.55) cells.push({ x, y });
    }
  }
  return cells;
}

const QR_CELLS = qrCells();

export function QrCode({ className = '' }: AssetProps) {
  // 定位角必须在二维码自身的 29×29 坐标系里画（会被外层 scale 放大），
  // 直接用像素画会让它比整张码还大——这是最容易犯的 SVG 缩放错误
  const finder = (ox: number, oy: number) => (
    <g key={`${ox}-${oy}`}>
      <rect x={ox} y={oy} width="7" height="7" rx="1" fill="#111" />
      <rect x={ox + 1} y={oy + 1} width="5" height="5" rx="0.8" fill="#fff" />
      <rect x={ox + 2} y={oy + 2} width="3" height="3" rx="0.5" fill="#111" />
    </g>
  );

  return (
    <svg
      viewBox="0 0 240 280"
      className={`${BLOCK} ${className}`}
      role="img"
      aria-label="收款二维码"
      style={{ fontFamily: 'inherit' }}
    >
      <rect width="240" height="280" rx="5" fill="#fff" />
      <text x="120" y="30" textAnchor="middle" fill="#1c1c1e" fontSize="12" fontWeight="600">
        扫码加入内部投资群
      </text>
      <text x="120" y="47" textAnchor="middle" fill="#8a8a8e" fontSize="8.5">
        每日限额 200 人 · 需审核
      </text>

      <rect x="33" y="60" width="174" height="174" rx="6" fill="#fff" stroke="#e6e7eb" />
      <g transform="translate(36 63) scale(5.8)">
        {QR_CELLS.map((c) => (
          <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width="0.92" height="0.92" fill="#111" />
        ))}
        {finder(0, 0)}
        {finder(22, 0)}
        {finder(0, 22)}
      </g>

      {/* 中间嵌一个 logo，真实二维码都这么干；遮住中心码点也不影响观感 */}
      <rect x="101" y="128" width="38" height="38" rx="7" fill="#fa5151" />
      <text x="120" y="152" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="700">
        赚
      </text>

      <text x="120" y="256" textAnchor="middle" fill="#1c1c1e" fontSize="10" fontWeight="500">
        长按识别二维码
      </text>
      <text x="120" y="271" textAnchor="middle" fill="#b0b0b6" fontSize="7.5">
        该二维码 30 分钟内有效
      </text>
    </svg>
  );
}

/* ───────────────────────── 伪造"别人也赚到了"聊天截图 ───────────────────────── */

/**
 * 群里的"已到账"截图。这是刷单诈骗的标准道具：
 * 受害者之所以付款，不是因为相信骗子，而是因为"群里其他人都赚到了"（社会认同）。
 * 所以这张图必须全是绿色到账气泡，而且金额层层递增。
 */
export function ChatScreenshot({ className = '' }: AssetProps) {
  const rows = [
    { name: '财务-小周', amount: '¥ 128.00', time: '20:12' },
    { name: '会员  Jenny', amount: '¥ 480.00', time: '20:26' },
    { name: '老客户·王哥', amount: '¥ 1,200.00', time: '20:39' },
    { name: '小鱼儿', amount: '¥ 2,600.00', time: '20:52' },
  ];

  return (
    <svg
      viewBox="0 0 300 320"
      className={`${BLOCK} ${className}`}
      role="img"
      aria-label="群内到账截图"
      style={{ fontFamily: 'inherit' }}
    >
      <rect width="300" height="320" rx="5" fill="#f5f5f5" />
      <rect width="300" height="34" fill="#ededed" />
      <text x="16" y="21" fill="#1c1c1e" fontSize="10">
        ‹
      </text>
      <text x="150" y="21" textAnchor="middle" fill="#1c1c1e" fontSize="10.5" fontWeight="500">
        任务派单·3群(128)
      </text>
      <text x="284" y="21" textAnchor="end" fill="#1c1c1e" fontSize="12">
        ···
      </text>

      <text x="150" y="50" textAnchor="middle" fill="#999" fontSize="8">
        今天 20:08
      </text>

      {rows.map((r, i) => {
        const y = 62 + i * 64;
        return (
          <g key={r.name}>
            <rect x={14} y={y} width="16" height="16" rx="2" fill="#b9c6d6" />
            <text x="22" y={y + 11} textAnchor="middle" fill="#fff" fontSize="7.5">
              {r.name.slice(0, 1)}
            </text>
            <text x="36" y={y + 10} fill="#9a9a9a" fontSize="7.5">
              {r.name}
            </text>
            {/* 绿色气泡：微信自己发的才是绿，所以这些"到账"截图全是本人视角 */}
            <rect x="36" y={y + 15} width="150" height="34" rx="3" fill="#95ec69" />
            <path d={`M36 22l-5 4 5 4z`} fill="#95ec69" transform={`translate(0 ${y})`} />
            <text x="46" y={y + 32} fill="#1c1c1e" fontSize="8.5">
              任务佣金已到账
            </text>
            <text x="46" y={y + 44} fill="#1c1c1e" fontSize="10" fontWeight="600">
              {r.amount}
            </text>
            <text x="196" y={y + 30} fill="#b0b0b6" fontSize="7">
              {r.time}
            </text>
          </g>
        );
      })}

      <rect x="0" y="296" width="300" height="24" fill="#ededed" />
      <text x="16" y="311" fill="#9a9a9a" fontSize="8">
        🎤
      </text>
    </svg>
  );
}

/* ───────────────────────── 分发 ───────────────────────── */

const ASSET_MAP: Record<ImageAsset, (p: AssetProps) => React.JSX.Element> = {
  transfer_receipt: TransferReceipt,
  police_badge: PoliceBadge,
  staff_card: StaffCard,
  order_detail: OrderDetail,
  profit_chart: ProfitChart,
  qr_code: QrCode,
  chat_screenshot: ChatScreenshot,
};

/** 按 ImageAsset 取对应 SVG。渲染层只认 asset 字符串，不关心具体实现 */
export function FakeAsset({ asset, className }: { asset: ImageAsset; className?: string }) {
  const Comp = ASSET_MAP[asset] ?? TransferReceipt;
  return <Comp className={className} />;
}
