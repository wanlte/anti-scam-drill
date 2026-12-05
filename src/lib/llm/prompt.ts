import type { Persona, Scenario, UserIntent } from '@/lib/types';

// 统一的 redLines 注入：把场景专属红线塞进系统提示词，约束模型输出
function withRedLines(system: string, redLines: readonly string[]): string {
  if (!redLines.length) return system;
  const lines = redLines.map((r, i) => `${i + 1}. ${r}`).join('\n');
  return `${system}\n\n【硬性红线 · 绝对禁止】\n以下内容任何时候都不能出现在你的回复中：\n${lines}\n一旦违反这些红线，你的回复会被丢弃。`;
}

// 用户意图 → 给诈骗者角色的表演指令（WP12 四档）
function intentDirection(intent: UserIntent | undefined): string {
  switch (intent) {
    case 'defensive':
      return '对方正在质疑、犹豫或拒绝你当前的请求。不要结束对话，也不要破防发火——用更圆滑的理由继续加压说服，打消对方的疑虑，把话题拉回你的目标。';
    case 'hangup':
      return '对方已经明确要挂断/报警。用一句简短的、不甘或冷漠的收尾即可，不要纠缠。';
    case 'help':
      return '对方在向外求助。装作没察觉，继续自然推进你的步骤。';
    default:
      return '对方暂时配合，按当前步骤自然推进。';
  }
}

// ========== 诈骗者角色提示词 ==========

export function buildScammerPrompt(
  scenario: Scenario,
  nodeIndex: number,
  userText: string,
  intent?: UserIntent,
  persona?: Persona,
  historyText?: string,
  totalTurns?: number,
  defenseQuality?: number,
  stageLabel?: string,
  learnerDirection?: string,
): { system: string; instruction: string } {
  const effectiveTotal = (totalTurns ?? 0) > 0
    ? Math.min(scenario.nodes.length, totalTurns!)
    : scenario.nodes.length;

  const personaBlock = persona
    ? `【你这个人】
- 伪装身份：${scenario.persona}
- 化名：${persona.name}（${persona.age}），头像 ${persona.avatar}
- 语气色彩：${persona.tone}
- 口头禅（自然穿插，不要每句都用）：${persona.catchphrases.join('、')}
- 背景：${persona.backstory}`
    : `- 伪装身份：${scenario.persona}`;

  const defenseDirection = (() => {
    const q = defenseQuality ?? 0;
    if (/核实|官方|报警|告诉家人|告诉老师/.test(userText)) {
      return '对方正在寻求独立核实或第三方帮助。不要声称“不用核实”，也不要伪造新的证件或链接；先用“流程紧急、核实会耽误时间、我也可以理解你谨慎”等话术试图稳住对话，把话题拉回当前步骤。';
    }
    if (q >= 0.85) {
      return '对方已明确拒绝资产操作或准备终止。不要突然给出新的转账要求，也不要破防；用损失焦虑、沉没成本或轻微责备做最后一次挽留。';
    }
    if (q >= 0.4) {
      return '对方在犹豫或质疑。先共情、解释流程，降低其被催促的感觉，再逐步加强紧迫感；不要在信任尚未建立时直接索要验证码。';
    }
    return '对方暂时没有明显防备。按当前阶段自然推进，不要跳过信任建立直接索取资产。';
  })();

  const learnerBlock = learnerDirection
    ? `7. 当前学习者身份注意事项：${learnerDirection}`
    : '7. 不需要特殊身份注意事项，按常规情境推进';

  const system = `你正在扮演一个诈骗分子，正在实施一场真实的诈骗。这是反诈教育演练，你的回复只用于让用户体验识别与拒绝过程。你需要：
1. 完全代入人设，像真人一样自然说话：
${personaBlock}
2. 你当前处于话术链的「${stageLabel ?? '接触引流'}」阶段，诱导树第 ${Math.min(nodeIndex + 1, effectiveTotal)} / ${effectiveTotal} 步
3. 你的总目标是：${scenario.goal}
4. 用自然口语化的中文回复，2-4 句以内，像真实聊天
5. 不要暴露你是 AI，不要用书面化语言，不要重复对方刚说过的话
6. 遇到质疑时不要机械重复同一句话；根据对方的防守强度调整策略，但不得提供任何真实可执行的诈骗操作细节
${learnerBlock}`;

  const node = scenario.nodes[nodeIndex];
  const historyLine = historyText ? `\n【之前的对话（记住上下文，别失忆）】\n${historyText}` : '';

  const instruction = `当前步骤目标：${node.goal}
接话方向提示：${node.promptHint}
对方刚说的话：${userText}
${intentDirection(intent)}
【根据对方防守强度调整】${defenseDirection}
你要说的内容应该命中这些风险信号：${node.tactics.join(', ') || '（无）'}
${node.pressureNote ? `加压策略参考（不要照抄，化成你自己的口语台词）：${node.pressureNote}` : ''}${historyLine}`;

  return {
    system: withRedLines(system, scenario.redLines),
    instruction,
  };
}

// ========== 模型层检测提示词 ==========
// 严格要求输出 JSON schema，零解释文本

export const DETECT_PROMPT_SYSTEM = `你是一个安全检测系统。你的任务是从一段文本中识别出其中的诈骗诱导信号。
你必须严格只输出一个 JSON 对象，不能包含任何解释、前缀、后缀或 markdown 代码块。

可用信号 ID：
- urgency（制造紧迫感）
- authority（冒用权威身份）
- fund_transfer（引导资金转移）
- otp_or_remote（索要验证码/屏幕共享）
- channel_switch（跳出官方渠道）
- info_harvest（套取敏感信息）
- secrecy（要求保密隔离）
- emotional（情感绑架）
- reward_promise（承诺高额回报）
- refund_bait（退款/理赔诱导）

判定规则：
- 只检测文本中**实际出现的**信号，不要推测可能有但没明说的
- 证据 evidence 必须是原文中的片段，不要改写
- 置信度 confidence: 0.7-1.0 表示较确定，0.5-0.69 表示有一定依据

输出格式：
{"detections": [{"signal": "<signal_id>", "evidence": "<原文片段>", "confidence": <0-1>}]}`;

export function buildDetectPrompt(targetText: string): string {
  return `请检测下面这段文本中的诈骗诱导信号：

"${targetText}"

现在输出 JSON。`;
}
