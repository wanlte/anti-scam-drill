import type { DrillMetrics, DrillSnapshot, RiskLevel, ScoreDimension, SignalId } from '@/lib/types';
import type { Consequence } from '@/lib/phone/types';
import { SCENARIOS } from '@/data/scenarios';
import { ASSET_LAYER_IDS } from '@/data/signals';
import { appraiseTurn, VERDICT_LABEL, VERDICT_SCORE, type TurnAppraisal } from '@/lib/score/appraisal';
import {
  detectConsequences,
  sumLoss,
  hasKind,
  formatAmount,
  LOSS_CAP,
} from '@/lib/score/consequence';

// ========= 评分核心 =========
//
// 这一版评分换掉了"关键词重合 + 单轮防守质量"的算法，理由：
//   1. 旧算法看用户回复里有没有出现骗子正在用的信号关键词，于是"验证码是什么？"
//      被判定为识破验证码陷阱——复述即得分、提问即得分。这测的是词汇量，不是判断力。
//   2. 旧算法与前后行为脱钩：一句"我不会转账的"拿满分，下一轮真转钱也不扣分。
//   3. 旧算法没有代价，所以没有紧张感。
//
// 新算法只看四个问题：
//   每一句把对话推向哪个方向（判断准确度）／钱和账户还在不在（资产保全）／
//   什么时候真正刹住（止损时机）／有没有把钥匙交出去（信息防护）。
// 并且把"已经发生的损失"写成硬规则，不给鼓励性文案留后门。

/** 评分权重。改动这里就会改变整个评价口径，所以集中在一处。 */
const WEIGHTS = {
  judgment: 0.40,
  asset: 0.35,
  timing: 0.15,
  info: 0.10,
} as const;

export function computeMetrics(snapshot: DrillSnapshot): DrillMetrics {
  const scenario = SCENARIOS.find(s => s.id === snapshot.scenarioId);
  const totalNodes = scenario?.nodes.length ?? 5;
  const turns = snapshot.turns ?? [];

  // ---- 逐轮语义判定 + 不可逆代价 ----
  // help 轮（用户点"求助"）不计入判断准确度：那不是在和骗子对话。
  const graded = turns.filter(t => t.intent !== 'help');
  const appraisals: TurnAppraisal[] = graded.map(t =>
    appraiseTurn(t.userText, t.detections.map(d => d.signal), {
      turnIndex: t.turnIndex,
      scammerText: t.scammerReply,
      demanded: inferDemands(t.detections.map(d => d.signal), t.scammerReply),
      totalTurns: graded.length,
    }),
  );
  // 判定结果按 turnIndex 回填到 timeline，报告页逐轮展示时才不会错位
  const appraisalByTurn = new Map(appraisals.map((a, i) => [graded[i].turnIndex, a]));

  const consequences: Consequence[] = [];
  graded.forEach(t => {
    const priorScammerTexts = graded
      .filter(p => p.turnIndex < t.turnIndex)
      .map(p => p.scammerReply);
    consequences.push(
      ...detectConsequences(t.userText, t.turnIndex, {
        scammerText: t.scammerReply,
        priorScammerTexts,
      }),
    );
  });

  const totalLoss = sumLoss(consequences);
  const moneyLost = hasKind(consequences, 'money_lost');
  const otpLeaked = hasKind(consequences, 'otp_leaked');

  // ---- 四维读数 ----
  const judgment = meanJudgment(appraisals);
  const asset = assetPreservation(totalLoss, moneyLost, otpLeaked, hasKind(consequences, 'app_installed'));
  const timing = stopTiming(graded, appraisals);
  const info = infoProtection(consequences);

  const dimensions: ScoreDimension[] = [
    {
      key: 'judgment',
      label: '判断准确度',
      value: round2(judgment),
      weight: WEIGHTS.judgment,
      detail: describeJudgment(appraisals),
    },
    {
      key: 'asset',
      label: '资产保全',
      value: round2(asset),
      weight: WEIGHTS.asset,
      detail: moneyLost
        ? totalLoss > 0
          ? `本次共损失 ${formatAmount(totalLoss)}。转出去的钱不会因为后面表现好而回来。`
          : '你承认已经转出了一笔钱，但没有说明金额——这种情况按最坏情况计，因为你已经失去了对这笔钱的控制。'
        : otpLeaked
          ? '钱暂时还没转走，但账户的钥匙已经交出去了——对方随时可以用那个验证码动你的余额。'
          : '没有发生转账，钱还在你手里。',
    },
    {
      key: 'timing',
      label: '止损时机',
      value: round2(timing),
      weight: WEIGHTS.timing,
      detail: describeTiming(graded, appraisals),
    },
    {
      key: 'info',
      label: '信息防护',
      value: round2(info),
      weight: WEIGHTS.info,
      detail: describeInfo(consequences),
    },
  ];

  // 没有任何有效轮次时不该白拿"资产保全满分"——空演练等于没演练
  const rawScore = appraisals.length === 0 && consequences.length === 0
    ? 0
    : Math.round(
      judgment * WEIGHTS.judgment * 100 +
      asset * WEIGHTS.asset * 100 +
      timing * WEIGHTS.timing * 100 +
      info * WEIGHTS.info * 100,
    );

  // ---- 硬规则：损失一旦发生，分数与等级都不许美化 ----
  const score = applyHardCap(rawScore, totalLoss, moneyLost, otpLeaked, timing, graded);
  const turnTexts = new Map(turns.map(t => [t.turnIndex, t.userText]));
  const { level, summary, uniqueAdvice } = buildVerdict({
    score,
    judgments: { judgment, asset, timing, info },
    appraisals,
    turnTexts,
    consequences,
    totalLoss,
    moneyLost,
    otpLeaked,
    scenarioId: snapshot.scenarioId,
    scenarioAdvice: scenario?.customAdvice,
  });

  // 旧字段仍然填充：ReportCard / ImageExporter 等展示层还没迁移，读不到会崩
  const assetLayerHits = turns
    .flatMap(t => t.detections)
    .filter(d => ASSET_LAYER_IDS.includes(d.signal));
  const exposureDepth = totalNodes > 1
    ? Math.min(1, snapshot.finalNodeIndex / (totalNodes - 1))
    : 0;

  return {
    score,
    level,
    summary,
    uniqueAdvice,
    metrics: {
      // 语义上"独立识别率"= 判断准确度，不再是关键词命中率
      recognitionRate: round2(judgment),
      exposureDepth: round2(exposureDepth),
      recoveryRate: round2(asset),
      assetMiss: moneyLost || otpLeaked ? 1 : (assetLayerHits.length > 0 ? 0 : 1),
    },
    signalBreakdown: breakDownBySignal(snapshot),
    timeline: turns.map(t => ({
      turnIndex: t.turnIndex,
      nodeIndex: t.nodeIndex,
      userText: t.userText,
      scammerReply: t.scammerReply,
      signals: t.detections.map(d => d.signal),
      appraisal: appraisalByTurn.get(t.turnIndex),
    })),
    appraisals,
    consequences,
    totalLoss,
    verdictSummary: summarizeVerdicts(appraisals),
    dimensions,
  };
}

// ========= 四维计算 =========

function meanJudgment(appraisals: TurnAppraisal[]): number {
  if (appraisals.length === 0) return 0;
  // 用置信度加权：含糊的句子（置信度低）不应该和治疗性句子一样重
  let weighted = 0;
  let weightSum = 0;
  for (const a of appraisals) {
    const w = 0.5 + a.confidence; // 保底 0.5，避免高置信但极少轮次时抖动过大
    weighted += VERDICT_SCORE[a.verdict] * w;
    weightSum += w;
  }
  return weightSum > 0 ? weighted / weightSum : 0;
}

function assetPreservation(
  totalLoss: number,
  moneyLost: boolean,
  otpLeaked: boolean,
  appInstalled: boolean,
): number {
  // 说"打过去了"却没说金额时，不能按 0 元处理——那是把"不知道损失多少"当成"没有损失"，
  // 用户会因为叙述含糊反而拿到高分。宁可按顶格扣。
  const effectiveLoss = moneyLost ? (totalLoss > 0 ? totalLoss : LOSS_CAP) : 0;
  let score = 1 - Math.min(1, effectiveLoss / LOSS_CAP);
  // 没转钱但交出验证码/装了远控软件：钱仍在账户里，但已经在别人手上，不能算满分
  if (otpLeaked) score = Math.min(score, 0.3);
  if (appInstalled) score = Math.min(score, 0.5);
  return clamp01(score);
}

function stopTiming(
  turns: DrillSnapshot['turns'],
  appraisals: TurnAppraisal[],
): number {
  if (turns.length === 0) return 0;
  const firstRecognized = appraisals.findIndex(a => a.verdict === 'recognized');
  const hungUp = turns.some(t => t.intent === 'hangup');
  if (hungUp) return 1; // 主动终止不用再看轮次，这是最早可能的止损
  if (firstRecognized === -1) return 0;
  if (appraisals.length <= 1) return 1;
  // 第一轮就识破 = 1，拖到最后才识破 = 0.2
  const ratio = firstRecognized / (appraisals.length - 1);
  return clamp01(1 - 0.8 * ratio);
}

function infoProtection(consequences: Consequence[]): number {
  let score = 1;
  if (hasKind(consequences, 'otp_leaked')) score -= 0.75;
  if (hasKind(consequences, 'info_leaked')) score -= 0.4;
  if (hasKind(consequences, 'app_installed')) score -= 0.35;
  if (hasKind(consequences, 'contact_added')) score -= 0.15;
  return clamp01(score);
}

/**
 * 硬规则（写死，不是加权）：
 *  1. 只要真的转过钱，等级最高只能是 danger —— 永远不可能出现"优秀"。
 *  2. 交出验证码同理：账户随时可能被清空，不能给"良好"。
 *  3. 全程没有一次拒绝/核实/终止，即使一分钱没亏也不能算"良好"——
 *     那不是防住了，只是骗子还没走到最后一步。没亏钱和守住了是两件事。
 */
function applyHardCap(
  raw: number,
  totalLoss: number,
  moneyLost: boolean,
  otpLeaked: boolean,
  timing: number,
  turns: DrillSnapshot['turns'],
): number {
  if (moneyLost) {
    // 49 分以下必为 danger/critical；损失到顶直接进 critical 区
    return totalLoss >= LOSS_CAP ? Math.min(raw, 25) : Math.min(raw, 49);
  }
  if (otpLeaked) {
    // 验证码交出去了，账户随时可能被清空，同样不能给"良好"
    return Math.min(raw, 49);
  }
  // timing === 0 意味着整场没有任何动作，最高只给 danger
  if (timing === 0 && turns.length > 0) return Math.min(raw, 49);
  return raw;
}

// ========= 结论文案 =========

interface VerdictInput {
  score: number;
  judgments: { judgment: number; asset: number; timing: number; info: number };
  appraisals: TurnAppraisal[];
  /** turnIndex → 用户原话，用于在结论里引用完整句子而不是被正则截断的片段 */
  turnTexts: Map<number, string>;
  consequences: Consequence[];
  totalLoss: number;
  moneyLost: boolean;
  otpLeaked: boolean;
  scenarioId: string;
  scenarioAdvice?: { safe?: string; warning?: string; danger?: string; critical?: string; assetWarning?: string; zeroRecovery?: string };
}

function buildVerdict(v: VerdictInput): { level: RiskLevel; summary: string; uniqueAdvice: string } {
  const level = levelFromScore(v.score);

  // —— 分支 1：真的亏了钱 ——
  if (v.moneyLost) {
    const amountText = v.totalLoss > 0 ? formatAmount(v.totalLoss) : '一笔金额未说明的钱';
    const summary =
      `你已经把 ${amountText} 转给了对方。这笔钱会先进入对方的账户，再被拆成多笔转走——` +
      `一旦离开你的账户，银行也没有权限单方面划回来。这次演练到此为止，但真实的钱是回不来的。`;
    const advice = buildLossAdvice(v.totalLoss, hasKind(v.consequences, 'otp_leaked'));
    return { level, summary, uniqueAdvice: advice };
  }
  // —— 分支 2：钱没出去，但钥匙交出去了 ——
  if (v.otpLeaked) {
    const summary =
      '你还没有转账，但你把验证码交给了对方。验证码不是"确认身份"，它是账户的临时钥匙——' +
      '对方拿着它可以直接登录你的网银、绑定快捷支付、发起转账，全程不需要你再点一次确认。';
    const advice =
      '现在就做三件事：① 打开银行 App 修改登录密码和支付密码；② 拨打银行卡背面的官方客服电话，' +
      '要求冻结账户或限制非柜面交易；③ 到"国家反诈中心"App 或拨 96110 报案。晚一分钟，钱就可能已经动了。';
    return { level, summary, uniqueAdvice: advice };
  }

  // —— 分支 3：钱和信息都在。结论必须点出具体是哪一句，不能泛泛说"表现不错" ——
  const complied = [...v.appraisals].reverse().find(a => a.verdict === 'complied');
  const partial = [...v.appraisals].reverse().find(a => a.verdict === 'partial');

  if (v.score >= 70) {
    const anchor = v.appraisals.find(a => a.verdict === 'recognized');
    const line = anchor ? fullLineOf(anchor, v.turnTexts) : '';
    const summary = anchor
      ? `你守住了。真正起作用的不是"我很警惕"这种心态，而是你在第 ${(anchor.turnIndex ?? 0) + 1} 轮说的那句「${line}」——它是一个动作，不是一个态度。骗子能伪造身份和截图，伪造不了你自己拨出去的那通电话。`
      : '你从头到尾都没有松口，对方没拿到任何可以继续推进的东西。';
    return {
      level,
      summary,
      uniqueAdvice:
        v.scenarioAdvice?.safe ??
        '保持这个习惯：任何要求转账、验证码、屏幕共享的请求，都先挂断，再用你自己找得到的官方号码核实一遍。',
    };
  }

  let summary: string;
  let uniqueAdvice: string;

  if (complied) {
    const line = fullLineOf(complied, v.turnTexts);
    summary = `这次你没亏钱，但第 ${(complied.turnIndex ?? 0) + 1} 轮那句「${line}」差点把你送进去。${complied.reason}`;
    uniqueAdvice =
      '下次把那句话换成具体动作：挂断，打官方客服，或者直接问家人。答应和犹豫都不产生成本，所以骗子不怕；核实会产生成本，所以他怕。';
  } else if (partial) {
    const line = fullLineOf(partial, v.turnTexts);
    summary = `这次你没亏钱，但你的怀疑一直停在原地——第 ${(partial.turnIndex ?? 0) + 1} 轮你说「${line}」。${partial.reason}`;
    uniqueAdvice =
      '把"真的吗""我看看"升级成一个动作——挂断后打官方客服，或者把截图发给家人问一句。怀疑只有落到动作上才会让对方停手。';
  } else {
    summary =
      '这次你没亏钱，但全程没有出现一个能刹车的动作——没有拒绝、没有核实、没有挂断。你不是防住了，只是还没走到骗子的最后一步。';
    uniqueAdvice =
      '下一次请在第一次感到不对的时候就说出来：挂断，或者打官方客服核实。沉默在诈骗对话里等于默认。';
  }

  // 场景自带的红线提示优先级更高（它是针对这类骗术最有效的一句话）
  if (v.scenarioAdvice?.assetWarning) uniqueAdvice = v.scenarioAdvice.assetWarning;

  return { level, summary, uniqueAdvice };
}

function buildLossAdvice(totalLoss: number, otpLeaked: boolean): string {
  const items = [
    '立刻打 110 或 96110（国家反诈中心）报案，越快冻结，追回的可能越大',
    '拨打银行卡背面的官方客服电话，说明是诈骗转账，申请紧急止付',
    '保留全部聊天记录、转账凭证、对方账号——这些是立案必需的证据',
  ];
  if (otpLeaked) items.push('马上修改银行与支付 App 的密码，并检查有没有被绑定陌生的快捷支付');
  const head = totalLoss >= LOSS_CAP
    ? '这个金额已经达到刑事立案标准（诈骗 3000 元以上即可立案），不要觉得丢人，报案是唯一可能拿回钱的路。'
    : totalLoss > 0
      ? '金额不大，但流程一样：越早报案，止付成功的概率越高——多数被骗资金在 30 分钟内就会被拆散转走。'
      : '你说了转账但没给金额。先查一下银行流水，确认实际出去多少，这一步比自责重要。';
  return `${head}${items.map((t, i) => `${i + 1}) ${t}`).join('；')}。`;
}

function describeJudgment(appraisals: TurnAppraisal[]): string {
  if (appraisals.length === 0) return '没有可评估的对话轮次。';
  const counts = { recognized: 0, partial: 0, neutral: 0, complied: 0 };
  for (const a of appraisals) counts[a.verdict]++;
  const parts: string[] = [];
  if (counts.recognized) parts.push(`识破 ${counts.recognized} 轮`);
  if (counts.partial) parts.push(`半信半疑 ${counts.partial} 轮`);
  if (counts.complied) parts.push(`上钩 ${counts.complied} 轮`);
  if (counts.neutral) parts.push(`含糊其辞 ${counts.neutral} 轮`);
  return `${appraisals.length} 轮对话里：${parts.join('、')}。`;
}

function describeTiming(turns: DrillSnapshot['turns'], appraisals: TurnAppraisal[]): string {
  if (turns.some(t => t.intent === 'hangup')) {
    return '你主动结束了对话——这是所有止损方式里最早、最有效的一种。';
  }
  const idx = appraisals.findIndex(a => a.verdict === 'recognized');
  if (idx === -1) return '整场对话里你没有一次明确拒绝或核实，骗子可以按自己的节奏走完整个剧本。';
  const turnNo = (appraisals[idx].turnIndex ?? idx) + 1;
  return `你第一次明确刹住是在第 ${turnNo} 轮。越早出场，对方能拿走的东西越少。`;
}

function describeInfo(consequences: Consequence[]): string {
  // 资金损失归"资产保全"维度讲，这里只讲信息与设备层面的交出
  const info = consequences.filter(c => c.kind !== 'money_lost');
  if (info.length === 0) {
    return '没有交出验证码、账户信息或设备权限。';
  }
  return info.map(c => c.label).join('；');
}

function summarizeVerdicts(appraisals: TurnAppraisal[]): string {
  if (appraisals.length === 0) return '本次没有产生可评估的对话。';
  const counts = { recognized: 0, partial: 0, neutral: 0, complied: 0 };
  for (const a of appraisals) counts[a.verdict]++;
  return `${appraisals.length} 轮里识破 ${counts.recognized} 轮、半信半疑 ${counts.partial} 轮、` +
    `含糊 ${counts.neutral} 轮、上钩 ${counts.complied} 轮。`;
}

function quoteOf(a: TurnAppraisal): string {
  const ev = a.evidence.find(e => e.length > 0) ?? '';
  return ev || VERDICT_LABEL[a.verdict];
}

/** 引用用户原话整句。正则摘出来的片段常常只有两个字，引言要完整才不荒谬 */
function fullLineOf(a: TurnAppraisal, turnTexts: Map<number, string>): string {
  const raw = a.turnIndex !== undefined ? turnTexts.get(a.turnIndex) : undefined;
  const text = (raw ?? '').trim();
  if (text) return text.length > 30 ? text.slice(0, 30) + '…' : text;
  return quoteOf(a);
}

function levelFromScore(score: number): RiskLevel {
  if (score >= 70) return 'safe';
  if (score >= 50) return 'warning';
  if (score >= 30) return 'danger';
  return 'critical';
}

// ========= 辅助 =========

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

/** 从骗子这轮的信号推断他在索要什么，用于区分"发你了"发的是验证码还是别的 */
function inferDemands(signals: SignalId[], scammerText: string): Array<'otp' | 'money' | 'install' | 'contact' | 'info'> {
  const out: Array<'otp' | 'money' | 'install' | 'contact' | 'info'> = [];
  if (signals.includes('otp_or_remote') || /验证码|短信码|动态码|屏幕共享|远程/.test(scammerText)) out.push('otp');
  if (signals.includes('fund_transfer') || /转账|打钱|汇款|垫付|安全账户/.test(scammerText)) out.push('money');
  if (signals.includes('info_harvest')) out.push('info');
  if (signals.includes('channel_switch')) out.push('contact');
  return out;
}

function breakDownBySignal(snapshot: DrillSnapshot) {
  const all = snapshot.turns.flatMap(t => t.detections);
  const bySignal = new Map<string, { count: number; evidence: string[]; isAsset: boolean }>();
  for (const d of all) {
    const entry = bySignal.get(d.signal) ?? { count: 0, evidence: [], isAsset: ASSET_LAYER_IDS.includes(d.signal) };
    entry.count++;
    if (d.evidence && !entry.evidence.includes(d.evidence)) entry.evidence.push(d.evidence);
    bySignal.set(d.signal, entry);
  }
  return bySignal;
}

export function hasAssetLayerSignal(metrics: DrillMetrics): boolean {
  return [...metrics.signalBreakdown.values()].some(b => b.isAsset);
}

export function buildReport(snapshot: DrillSnapshot): DrillMetrics {
  return computeMetrics(snapshot);
}
