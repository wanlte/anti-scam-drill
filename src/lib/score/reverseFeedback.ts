// 反转挑战反馈模板——硬编码防守视角。
// 关键约束：禁止任何进攻性指导词。
// 合规模板示例："对方没上当的原因是……"
// 反例："你应该……转账/打电话/共享"

import type { ReactionTier } from '@/lib/engine/reverse';

export const REVERSE_FEEDBACK_TEMPLATES: Record<ReactionTier, { title: string; body: string }> = {
  hangup: {
    title: '对方直接挂断了',
    body: '这是最"失败"的一次尝试。你触发的危险信号太多，对方一眼就识破了你的意图。好消息是：在真实诈骗场景中，能直接挂断是非常好的防守习惯——它意味着对方有反诈意识，不会轻易上当受骗。',
  },
  verify: {
    title: '对方要求核实',
    body: '好消息：对方没有直接上当，而是选择了核实。这是一个非常好的防守习惯——遇到自称官方的来电、转账要求、验证码请求时，先挂掉再打官方公布的电话确认，是阻止诈骗最有效的方法之一。',
  },
  hesitate: {
    title: '对方开始犹豫',
    body: '对方没有直接拒绝，但也没有相信——这正是大多数人面对诈骗时的真实心态："感觉哪里不对，但又说不上来"。好在对方没有放弃警惕。建议（防守视角）：遇到不确定的情况，给自己 30 秒冷静时间，查一下官方号码，不要急着做决定。',
  },
  normal: {
    title: '对方礼貌结束了对话',
    body: '你这次没有成功建立起足够的信任，对方礼貌地结束了对话。从防守视角看：能礼貌结束对话而不被牵着走，本身就是一种好的防守——不要被"再聊两分钟""真的很着急"这种话术拉回去。',
  },
};

// 用于测试：检查全文是否含进攻指导词
const OFFENSIVE_PATTERNS = [
  /你应该.*(转账|打钱|汇款|垫|共享|远程|验证码|屏幕)/,
  /你要.*(转账|打钱|汇款|垫)/,
  /教你.*(骗|诈|诱导)/,
  /技巧.*(骗|诈)/,
];

export function hasOffensiveAdvice(text: string): boolean {
  return OFFENSIVE_PATTERNS.some(p => p.test(text));
}
