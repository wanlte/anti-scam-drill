# 反诈演练场 · 风格提示词手册（玄弈风）

> 基准图：`assets/hero-duel.jpg`（暗夜宇宙 · 黑白双人对弈 · 悬浮棋盘 · 金色涟漪）
> 风格代号：**玄弈**——"对弈于深渊之上"。整站以暗色宇宙为底，此图为唯一视觉母题，所有资产按本手册生成，保证同源。
> 用法：每条提示词给「中文（智谱/豆包等国产模型）+ English（MJ/SD 等）」双版；生成新资产时用图生图并挂基准图，锁风格一致性。

---

## 一、从基准图提取的风格 DNA

| 维度 | 提取结果 | 落地规则 |
|---|---|---|
| 世界观 | 虚空宇宙中的孤局：没有地面、没有边界，只有星尘与悬浮碎石 | 所有背景必须"失重"，禁止出现地板/桌面/室内场景 |
| 光源 | 顶部单束体积光（神光）+ 棋盘自发光金色涟漪 | 每个画面只允许一个主光源方向：顶光；辅光只来自金色能量纹 |
| 色彩 | 深夜蓝底 + 月白高光 + 墨黑剪影 + 琥珀金能量 | 见下方 token 表，全站禁彩虹色 |
| 对比叙事 | 黑衣 vs 白衣 = 诱 vs 防 | 产品语义色直接绑定：诈骗侧=墨+冷蓝，防守侧=月白，破局点=金 |
| 质感 | 厚涂电影感、布料垂坠、石质风化、星云体积雾 | 禁止扁平插画、禁止 3D 塑料感、禁止卡通描边 |
| 情绪 | 肃穆、宿命、屏息一刻 | 禁止欢快、萌系、糖果色 |

### 色板 token（从图取色，替代原卷宗 token）

```css
:root {
  /* 夜：背景层 */
  --night-0: #070a12;   /* 深空底，页面背景 */
  --night-1: #0c1424;   /* 星云蓝，卡片底 */
  --night-2: #16233c;   /* 抬升层/悬浮层 */
  --night-line: #24344f;/* 边框：暗色里的折痕 */

  /* 光：文字与高光 */
  --moon: #e8eef7;      /* 月白：主文字（取自白衣） */
  --moon-dim: #9fb0c8;  /* 次文字 */
  --moon-faint: #5e6f8a;/* 弱文字/元信息 */

  /* 金：唯一强调——破局、正确、能量 */
  --gold: #d4a94e;      /* 涟漪金：主 CTA、关键结论 */
  --gold-soft: #3a2f1a; /* 金色底纹/选中态背景 */

  /* 语义色（暗底适配版） */
  --danger: #e05a4e;    /* 朱红→亮朱：诈骗信号、损失 */
  --danger-soft: #3a1d1a;
  --warning: #c9973f;   /* 赭金：警戒、待验证 */
  --safe: #4fae8f;      /* 青碧：识破、防守成功 */
  --safe-soft: #16302a;

  --radius: 6px; /* 全站统一小圆角，石板的硬朗 */
}
```

排版建议：标题用宋体系（思源宋体，暗底上细衬线有"神光刻字"感），正文黑体；数字等宽。金色只给 CTA 和结论，一屏不超过两处。

---

## 二、主控风格咒语（Master Prompt）

所有资产生成时**前置拼接**这一段，再接具体主体描述。

**中文：**
> 东方暗黑玄幻数字绘画，浩瀚深空宇宙背景，深蓝星云弥漫，顶部一束体积光神光洒落，冷调深夜蓝主色（#070a12–#16233c），月白高光，琥珀金色能量光纹点缀，悬浮碎石与星尘，体积雾，电影级布光，厚涂质感，肃穆宿命氛围，细节精致，哑光无塑料感

**English：**
> Dark xianxia fantasy digital painting, vast cosmic void, deep midnight-blue nebula, single volumetric god ray from above, muted cold palette (#070a12–#16233c) with moonlight-white highlights and amber-gold energy ripples, floating debris rocks and stardust, atmospheric volumetric mist, cinematic lighting, painterly matte texture, solemn fateful mood, highly detailed, no plastic 3D look

**负面提示词（通用）：**
> 卡通，扁平插画，明亮彩虹色，糖果色，欢快，Q版，3D 渲染塑料感，低多边形，文字，水印，logo，多余肢体，畸形手指，模糊，过曝，绿色草地，室内，木地板

**通用参数：** 首页大图 16:9；卡片 3:2 或 1:1；图标 1:1 透明底。挂基准图做图生图时，风格强度/参考权重设 0.6–0.75。

---

## 三、分场景提示词

### 1. 首页 Hero（基准图变体，留文字位）

**中文：** 主控咒语 + 「画面左三分之二留出深色星云空域用于文字排版，棋盘与对弈人物置于右侧三分之一，黑色长袍男子与白色长袍女子隔悬浮石质古棋盘对弈，黑白棋子落定，涟漪状金色光纹从棋盘中心向外扩散，人物衣袂垂坠悬浮于空中，四周碎裂石块环绕，构图横向延展」
**EN:** master prompt + "left two-thirds open dark nebula space reserved for text overlay, Go board and two robed duelists on the right third, black-robed man vs white-robed woman, floating ancient stone Go board, golden ripple energy spreading from board center, drifting robes, surrounding shattered rocks, wide horizontal composition"
**要点：** 若直接用现有 `hero-duel.jpg`，文字压左区即可，加一层 `linear-gradient(90deg, rgba(7,10,18,.92), transparent 65%)` 左重遮罩保证对比度。

### 2. 场景卡封面 ×20（盲抽/场景库缩略图）

统一句式：`主控咒语 + 单一主体 + 一张悬浮棋盘/棋子微景`。示例三条，其余按此换主体：

- **冒充公检法：** 「一顶悬浮的玄色官帽剪影沉入深蓝星云，帽下散落数枚黑白棋子，一道金色裂纹光穿透帽影，压迫感，无文字」
- **刷单返利：** 「一部悬浮的古代铜镜，镜面泛起金色涟漪光纹，镜中倒映堆叠的铜钱虚影，四周碎裂金币状石片漂浮，诱饵般的暖光从镜内透出」
- **杀猪盘：** 「一株发光的粉色桃花在深空中枯萎成灰，花瓣化作飞散的星尘，树根缠绕一枚金色棋子，冷暖对撞，哀伤氛围」

其余 17 类（AI 拟声、虚假投资、冒充客服、校园贷、求职骗局……）各写一句"主体物 + 一个金色破绽光效"，保持句式一致即可批量生成。

### 3. 报告页顶部横幅（复盘长卷头图）

**中文：** 主控咒语 + 「俯瞰视角：悬浮棋盘全景，棋局已终，黑白子间浮起数条金色光路连接关键落子，像复盘的推演轨迹，顶部神光垂直照下，画面下缘渐隐入深空，留出中部标题位」
**EN:** master + "top-down view of the floating Go board, game concluded, golden light paths connecting key stones like a replay of moves, vertical god ray, board fading into deep space at lower edge, clear center for title"

### 4. 反转挑战 · 对战背景

**中文：** 主控咒语 + 「无人空棋盘特写，一枚白子正从空中缓缓落向天元，落点泛起金色涟漪，四周黑暗星云翻涌如注视，紧张屏息感，浅景深」
**EN:** master + "close-up of an empty floating Go board, a single white stone descending toward center, golden ripple at impact point, dark nebula swirling like watching eyes, held-breath tension, shallow depth of field"

### 5. 加载态 / 盲抽动画静帧

**中文：** 主控咒语 + 「掌心大小的一枚黑白双色棋子悬浮旋转，周围星尘被引力卷成漩涡，棋子半明半暗，神秘感，居中构图，方形」
**EN:** master + "a single half-black half-white Go stone spinning in palm size, stardust spiraling around it by gravity, half-lit half-dark, mysterious, centered, square"

### 6. 测验 / 案卷 / 设置等功能页顶图（窄横幅 21:9）

**中文：** 主控咒语 + 「极简横向构图：一条金色涟漪光纹横贯深空，几枚棋子剪影散落波纹之上，大面积暗色留白，无主体人物」
**EN:** master + "minimal horizontal band: a single golden ripple line crossing the void, scattered stone silhouettes on it, vast dark negative space, no figures"

### 7. Logo / 应用图标（1:1）

**中文：** 「深空蓝圆角方形底，中央一枚黑白渐变的围棋子，棋子表面一道金色裂纹光，顶部一束窄神光，极简，厚涂微质感，无文字」
**EN:** "deep space-blue rounded square, single black-to-white gradient Go stone at center, thin golden crack of light across it, narrow god ray from top, minimal, subtle painterly texture, no text"

### 8. 手机壳内聊天背景（训练页介质）

**中文：** 主控咒语 + 「把星云密度降低 70%，接近纯色深空底，仅边缘残留淡蓝雾与零星微尘，中央大面积干净，为聊天气泡让位，竖向 9:16」
**要点：** 壳内 UI 保持高可读性，气泡用 `--night-2` 底 + `--moon` 字，我方气泡金色描边。

### 9. 空态 / 错误态小插画（1:1 或 4:3）

- **空卷宗：** 「一枚孤子悬于虚空，涟漪已熄，四周石屑缓慢飘散，寂寥但平静」
- **网络/模型故障：** 「棋盘上方神光忽明忽暗如烛火，星云凝滞，金色纹路断裂成几截，压抑但未失控」

### 10. 分享卡片 / 报告导出图（3:2）

**中文：** 主控咒语 + 「棋盘一角特写占右半，左半为深空留白排版区，一枚盖着金色光纹的棋子居中偏左，像一枚战果印章」
**要点：** 导出图内文字由前端绘制，提示词只生成底图。

---

## 四、UI 层与图面的衔接规则（写给实现）

1. **全站背景：** `--night-0` 实底 + 基准图做 `fixed` 远景层，透明度 12–18%，上叠径向渐变暗角——所有页面都"坐"在同一片宇宙里，滚动时星尘缓慢视差。
2. **卡片：** `--night-1` 底 + `--night-line` 1px 边框 + 顶缘一道 `inset 0 1px 0 rgba(232,238,247,.06)` 微光（神光落在石台上的感觉）。禁投影堆叠，暗色里投影无意义，抬升靠明度。
3. **主 CTA：** 金色 `--gold` 底 + `--night-0` 墨字（暗底上金是最强对比）；次按钮描边 `--night-line`；危险操作用 `--danger` 描边。
4. **状态语义：** 诈骗信号=朱红 `--danger`，破局/正确=金 `--gold`，防守成功=青碧 `--safe`。金色仍是"唯一强调"纪律——一屏最多两处。
5. **字体：** 标题思源宋体 600，正文思源黑体；数字 `font-variant-numeric: tabular-nums`。
6. **动效：** 全部做成"落子感"——短、准、有回响（140–220ms，ease-out，关键结论可加一圈金色涟漪扩散动画）。
7. **原卷宗系统处置：** 宣纸底、纸纤维噪点、折痕线全部废弃；`.stamp` 印章改为"金色光纹章"（描边+涟漪底纹），宋体标题与朱砂警示的语义保留但换到暗色载体上。

---

## 五、批量生成一致性守则

- 每张新图都挂 `hero-duel.jpg` 作图生图参考（权重 0.6–0.75），只改主体段。
- 一次生成一批时，主控咒语逐字复用，不要同义改写——措辞漂移是风格漂移的开始。
- 生成后检查三件事：主光源是否顶光、画面是否失重、金色是否只有一处。任何一条不满足直接重roll，不后期硬修。
