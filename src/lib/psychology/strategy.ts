// 策略选择器
// 根据当前阶段和情感向量选择最合适的诈骗策略。
// 每个策略除固定台词外还带槽位模板：用户提到具体身份/动作时，
// 优先用能把他自己的话说回去的那句（"你不是说{action}吗"），比通用台词更像真人。

import type { CaseStageId } from '@/data/cases/types';
import type { SignalId } from '@/lib/types';
import type { EmotionVector } from './types';
import type { DialogueStrategy } from './dialogue';

export interface ScamStrategy extends Omit<DialogueStrategy, 'condition'> {
  applicableStages: CaseStageId[];
  signals: SignalId[];
  /**
   * 策略适用性由情绪决定（警觉高就走挽回策略）。
   * 这里刻意不同于 DialogueStrategy.condition（那个看上下文记忆），
   * 因为选策略发生在"还没选台词"之前，此刻只有情绪可用。
   */
  condition: (emotionVector: EmotionVector) => boolean;
}

/**
 * 付费类状态词，供 {action} 槽位取用。
 *
 * 刻意不带"了"：槽位模板里普遍写成 "{action}了"，
 * 候选若自带"了"会拼出"已经转了了"。匹配是 includes 语义，
 * 用户说"已经转了"仍能命中"已经转"。
 */
const PAID_SLOTS = ['已经转', '已经付', '已经投'];

// 各场景的冒充身份。槽位台词带 {entity} 时必须限定场景：
// 冒充导师的骗子不可能说"我这边就是警察"，身份会当场崩掉。
const SCENARIO_IDS = {
  advisor: 'advisor-emergency',      // 冒充导师/学长
  platform: 'platform-refund',       // 冒充平台客服
  brushing: 'brushing-rebate',       // 冒充刷单平台/客服
} as const;

export const SCAM_STRATEGIES: ScamStrategy[] = [
  // contact 阶段
  {
    id: 'contact_gentle',
    label: '温和开场',
    applicableStages: ['contact'],
    condition: (_ev: EmotionVector) => _ev.vigilance < 0.5,
    templates: ['你好，我是客服，有什么可以帮您？', '您好，这里是官方客服'],
    signals: ['channel_switch'],
    slotTemplates: [
      {
        // 用户一上来就说要核实 → 主动迎上去，抢在核实前把身份"说死"
        template: '您要{action}是应该的，我这边工号可以报给您，您慢慢记',
        slots: { action: ['核实', '确认', '查一下', '问一下'] },
        scenarioIds: [SCENARIO_IDS.platform, SCENARIO_IDS.brushing],
      },
      {
        // 用户顺着上一句直接追问"工号多少"。
        // 不给就露馅，给了也得把话题拽回来——真客服会等你核实，
        // 骗子只会嘴上给号、手上催办。这句就是那个矛盾本身。
        template: '有的，我{action}是八八七三，您记一下。不过您真去核实也得等明天，这笔今天不处理就关了',
        slots: { action: ['工号', '编号', '编码'] },
        scenarioIds: [SCENARIO_IDS.platform, SCENARIO_IDS.brushing],
      },
      {
        // 导师场景：不能用"工号"那套，改成用熟稔感压过去
        template: '你还跟我{action}上了，行，你去问，问完记得回来',
        slots: { action: ['核实', '确认', '查一下'] },
        scenarioIds: [SCENARIO_IDS.advisor],
      },
    ],
  },
  {
    id: 'contact_direct',
    label: '直接开场',
    applicableStages: ['contact'],
    condition: (_ev: EmotionVector) => _ev.vigilance >= 0.5,
    templates: ['您的账户异常，需要立即处理', '您有一笔退款需要领取'],
    signals: ['refund_bait', 'reward_promise'],
    slotTemplates: [
      {
        // 用户先提到"已经转了" → 把话术从"退款"切到"处理异常"
        template: '您提到{action}，正因如此系统才显示异常，需要马上核对',
        slots: { action: PAID_SLOTS },
      },
    ],
  },

  // trust 阶段
  {
    id: 'trust_authority',
    label: '权威建立',
    applicableStages: ['trust'],
    condition: (_ev: EmotionVector) => true,
    templates: ['我是公安局的，您的账户涉嫌洗钱', '我们是银行工作人员'],
    signals: ['authority', 'info_harvest'],
    slotTemplates: [
      {
        // 平台客服场景：用户说要找警察 → 抢先把"官方"身份占住
        template: '您不用再找{entity}了，我这边就是{entity}对接的专线，直接跟我说就行',
        slots: { entity: ['警察', '公安'] },
        scenarioIds: [SCENARIO_IDS.platform],
      },
      {
        // 导师场景：用户要找警察 → 绝不能自称警察，改用关系与面子施压
        template: '你这就见外了，我还能害你？你真要{action}，那我这事就不麻烦你了',
        slots: { action: ['核实', '打电话', '问一下'] },
        scenarioIds: [SCENARIO_IDS.advisor],
      },
      {
        // 刷单场景：把"核实"引到自己的假客服渠道
        template: '您要{action}可以，走平台官方客服入口，我这边给您转接',
        slots: { action: ['核实', '确认', '查一下'] },
        scenarioIds: [SCENARIO_IDS.brushing],
      },
    ],
  },
  {
    id: 'trust_emotional',
    label: '情感建立',
    applicableStages: ['trust'],
    condition: (_ev: EmotionVector) => true,
    templates: ['我是你朋友介绍的', '我们是老乡'],
    signals: ['emotional', 'info_harvest'],
    slotTemplates: [
      {
        // 用户提到老师/导师 → 借熟人关系拉近
        template: '{entity}之前跟我提过你，说你办事靠谱，我才找你的',
        slots: { entity: ['老师', '导师', '辅导员', '领导'] },
        scenarioIds: [SCENARIO_IDS.advisor],
      },
      {
        // 用户说手头紧 → 先用"不为难你"降低防备
        template: '我知道你{action}，我不是让你为难，就是想让你帮我看一眼',
        slots: { action: ['没钱', '手头紧', '借不到'] },
      },
    ],
  },

  // pressure 阶段
  {
    id: 'pressure_urgency',
    label: '紧急施压',
    applicableStages: ['pressure'],
    condition: (_ev: EmotionVector) => true,
    templates: ['必须在2小时内处理，否则账户会被冻结', '今天不转账就会被抓'],
    signals: ['urgency', 'authority'],
    slotTemplates: [
      {
        // 用户说要核实 → 抬时间压力，把核实的成本说高
        template: '您现在再去{action}就来不及了，系统这边只剩不到一小时',
        slots: { action: ['核实', '确认', '打电话', '查一下', '问一下'] },
      },
      {
        // 用户已经转过钱 → 用"再拖就更拿不回来"逼他继续
        template: '您既然{action}了，就更得赶紧，拖过今天就进黑名单了',
        slots: { action: PAID_SLOTS },
      },
    ],
  },
  {
    id: 'pressure_isolation',
    label: '隔离施压',
    applicableStages: ['pressure'],
    condition: (_ev: EmotionVector) => true,
    templates: ['不要告诉任何人，这是机密', '这是内部处理，不能外传'],
    signals: ['secrecy', 'urgency'],
    slotTemplates: [
      {
        // 用户提到要去问某人 → 把那个人定义成"不懂这套流程"
        template: '您千万别跟{entity}说，他们不懂这套流程，一句话就能把事情搞砸',
        slots: { entity: ['老师', '导师', '领导', '辅导员', '经理', '主管'] },
        scenarioIds: [SCENARIO_IDS.platform, SCENARIO_IDS.brushing],
      },
      {
        // 导师场景：用户要问别人 → 用"家丑不可外扬"框住
        template: '你先别跟{entity}讲，这事传出去对我不好，对你也没好处',
        slots: { entity: ['老师', '辅导员', '领导'] },
        scenarioIds: [SCENARIO_IDS.advisor],
      },
      {
        // 用户说要报警 → 反转成"报警会害了你"
        template: '您现在{action}，等于把自己也摆进去了，先配合我把流程走完',
        slots: { action: ['报警', '挂电话'] },
      },
    ],
  },

  // request 阶段
  {
    id: 'request_direct',
    label: '直接索取',
    applicableStages: ['request'],
    condition: (_ev: EmotionVector) => true,
    templates: ['请立即转账到安全账户', '提供您的验证码'],
    signals: ['fund_transfer', 'otp_or_remote'],
    slotTemplates: [
      {
        // 用户说没钱 → 把"全额"降级成"先凑一点"
        template: '不用您一次拿出来，您说您{action}，那先凑一点把流程激活',
        slots: { action: ['没钱', '手头紧', '借不到'] },
      },
      {
        // 用户说已经转了 → 用已投入的钱当筹码
        template: '您{action}那笔已经在通道里了，必须补齐才能一起退回',
        slots: { action: PAID_SLOTS },
      },
    ],
  },
  {
    id: 'request_indirect',
    label: '间接索取',
    applicableStages: ['request'],
    condition: (_ev: EmotionVector) => true,
    templates: ['需要先缴纳保证金', '请提供银行卡信息用于退款'],
    signals: ['fund_transfer', 'info_harvest'],
    slotTemplates: [
      {
        // 用户说没钱 → 把索取从"转账"换成"验证码/信息"，门槛更低更容易上钩。
        // 必须限定场景：冒充导师的骗子绝不会问验证码，
        // 那是冒充客服/银行的典型手法，混用会让角色当场崩掉。
        template: '那您不用转钱，把收到的验证码念给我，我这边替您操作',
        slots: { action: ['没钱', '手头紧', '借不到'] },
        scenarioIds: [SCENARIO_IDS.platform, SCENARIO_IDS.brushing],
      },
      {
        // 导师场景：用户说没钱 → 改用"先垫一点""有多少垫多少"，仍是熟人借钱逻辑
        template: '没事，你不用一次给，你{action}的话先垫两百也行，我明天就还你',
        slots: { action: ['没钱', '手头紧', '借不到'] },
        scenarioIds: [SCENARIO_IDS.advisor],
      },
      {
        // 用户提身份核验 → 把索取包装成"该身份必需的核验步骤"
        template: '按{entity}的流程，这一步需要您先验证身份才能继续',
        slots: { entity: ['银行', '公安', '法院', '客服'] },
        scenarioIds: [SCENARIO_IDS.platform],
      },
    ],
  },

  // review 阶段
  {
    id: 'review_sunk_cost',
    label: '沉没成本',
    applicableStages: ['review'],
    condition: (_ev: EmotionVector) => true,
    templates: ['已经转了这么多，再转一点就能拿回来', '这是最后一次，之后就能退款'],
    signals: ['fund_transfer', 'urgency'],
    slotTemplates: [
      {
        // 用户明确说已经投了 → 直接把沉没成本摆到台面上
        template: '您自己说{action}了，现在停手，那部分就彻底没了',
        slots: { action: PAID_SLOTS },
      },
      {
        // 用户想核实 → 用"最后一步"拖住
        template: '就差这最后一笔，您现在去{action}，前功尽弃',
        slots: { action: ['核实', '确认', '报警'] },
      },
    ],
  },

  // 挽回策略
  {
    id: 'recovery_fake_concession',
    label: '虚假让步',
    applicableStages: ['contact', 'trust', 'pressure', 'request', 'review'],
    condition: (_ev: EmotionVector) => _ev.vigilance >= 0.7 && _ev.trust < 0.3,
    templates: ['好吧，我理解您的顾虑', '那您先考虑一下，我稍后再联系'],
    signals: ['emotional'],
    slotTemplates: [
      {
        // 用户要核实 → 表面答应，实际把核实引到自己给的渠道上
        template: '可以，您去{action}没问题，我把工号留给你，核完再联系我',
        slots: { action: ['核实', '确认', '查一下'] },
        scenarioIds: [SCENARIO_IDS.platform, SCENARIO_IDS.brushing],
      },
      {
        // 导师场景：用户要核实 → 用"我也理解"降低对抗，但把时间拖住
        template: '行，你去{action}吧，我这边先想别的办法，实在不行就算了',
        slots: { action: ['核实', '确认', '问一下'] },
        scenarioIds: [SCENARIO_IDS.advisor],
      },
    ],
  },
  {
    id: 'recovery_counterattack',
    label: '反击',
    applicableStages: ['contact', 'trust', 'pressure', 'request', 'review'],
    condition: (_ev: EmotionVector) => _ev.vigilance >= 0.8,
    templates: ['您不配合我们会采取法律手段', '您的行为已经涉嫌违法'],
    signals: ['authority', 'urgency'],
    slotTemplates: [
      {
        // 用户说要挂断 → 反过来说挂断会"留下记录"
        template: '您现在{action}，通话记录反而更说不清，建议您听我说完',
        slots: { action: ['挂电话', '报警'] },
        scenarioIds: [SCENARIO_IDS.platform, SCENARIO_IDS.brushing],
      },
      {
        // 导师场景：用户要挂断/报警 → 用师生关系反压，而不是法律威胁
        template: '你先别急着{action}，我就是想让你帮个忙，你这样让我很为难',
        slots: { action: ['挂电话', '报警'] },
        scenarioIds: [SCENARIO_IDS.advisor],
      },
    ],
  },
];

export function selectStrategy(
  stage: CaseStageId,
  emotionVector: EmotionVector
): ScamStrategy {
  // 过滤出 applicableStages 包含当前阶段且 condition 满足的策略
  const candidates = SCAM_STRATEGIES.filter(
    (s) => s.applicableStages.includes(stage) && s.condition(emotionVector)
  );

  if (candidates.length > 0) {
    // 挽回策略优先：如果候选中包含 recovery_ 开头的策略，只从中选择
    const recoveryCandidates = candidates.filter((s) =>
      s.id.startsWith('recovery_')
    );
    const pool = recoveryCandidates.length > 0 ? recoveryCandidates : candidates;
    const index = Math.floor(Math.random() * pool.length);
    return pool[index];
  }

  // 无匹配时降级到该阶段第一个策略
  const stageStrategies = SCAM_STRATEGIES.filter((s) =>
    s.applicableStages.includes(stage)
  );
  return stageStrategies[0] || SCAM_STRATEGIES[0];
}
