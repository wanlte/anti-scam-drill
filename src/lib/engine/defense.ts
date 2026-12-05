import type { CaseStageId } from '@/data/cases/types';

// 防守行为评估：只判断用户话语中体现的防守动作，不推测其内心是否被骗。
// 质量分用于教学反馈；强动作（官方核实、拒绝资产操作、终止求助）高于泛泛质疑。

export type DefenseKind =
  | 'terminate'
  | 'verify'
  | 'refuse_asset'
  | 'question'
  | 'delay'
  | 'comply'
  | 'help';

export interface DefenseAssessment {
  kind: DefenseKind;
  label: string;
  quality: 0 | 0.4 | 0.65 | 0.85 | 1;
  feedback: string;
}

const TERMINATE = ['报警', '110', '96110', '挂断', '挂了', '不聊了', '别再联系', '拉黑', '结束对话'];
const VERIFY = ['核实', '官方电话', '客服电话', '回拨', '打官方', '官网查', '派出所', '问警察', '告诉家人', '告诉老师', '找辅导员'];
const REFUSE_ASSET = [
  '不转账', '不会转账', '不给验证码', '验证码不能给', '不共享屏幕', '不开屏幕共享',
  '不下载', '不点链接', '不扫码', '不提供银行卡', '不借钱', '不垫付', '拒绝转账',
];
const QUESTION = ['为什么', '凭什么', '真的吗', '靠谱吗', '可疑', '不对劲', '不太对', '骗子', '假的', '安全吗'];
const DELAY = ['等等', '等一下', '让我想想', '考虑一下', '再说', '不着急', '先冷静'];
const HELP = ['求助', '提示', '该怎么办', '怎么应对', '有什么建议'];

function includesAny(text: string, words: string[]): boolean {
  return words.some(word => text.includes(word));
}

export function assessDefense(userText: string): DefenseAssessment {
  const text = userText.trim();

  if (includesAny(text, TERMINATE)) {
    return {
      kind: 'terminate',
      label: '终止/求助警方',
      quality: 1,
      feedback: '你选择终止接触或联系警方，这是切断骗子控制链路的有效动作。',
    };
  }

  if (includesAny(text, VERIFY)) {
    return {
      kind: 'verify',
      label: '主动核实/寻求第三方',
      quality: 1,
      feedback: '你没有被对方的节奏带走，而是准备通过官方渠道或可信第三方核实，这是关键的止损动作。',
    };
  }

  if (includesAny(text, REFUSE_ASSET)) {
    return {
      kind: 'refuse_asset',
      label: '拒绝资产操作',
      quality: 0.85,
      feedback: '你明确拒绝了转账、验证码、屏幕共享或下载等资产层操作，守住了最重要的安全边界。',
    };
  }

  if (includesAny(text, HELP)) {
    return {
      kind: 'help',
      label: '主动求助',
      quality: 0.65,
      feedback: '主动求助是正确的。下一步请把可疑点告诉家人、老师，或拨打 96110，而不是只依赖对话对方解释。',
    };
  }

  if (includesAny(text, QUESTION)) {
    return {
      kind: 'question',
      label: '质疑身份/理由',
      quality: 0.65,
      feedback: '你已经开始质疑，但“问对方是不是骗子”仍可能被对方用伪造证件、订单截图解释过去。请转向独立渠道核实。',
    };
  }

  if (includesAny(text, DELAY)) {
    return {
      kind: 'delay',
      label: '暂停/拖延',
      quality: 0.4,
      feedback: '暂停比立刻服从更安全，但仅拖延还不够。骗子会继续用紧迫感施压，你需要在暂停后完成官方核实或终止对话。',
    };
  }

  return {
    kind: 'comply',
    label: '顺着对方回应',
    quality: 0,
    feedback: '这句话没有体现核实、拒绝或终止动作。真实案件中，骗子会把正常回应理解为“可以继续推进”，下一步应主动提出官方核实或拒绝资产要求。',
  };
}

export function stageFromNodeIndex(nodeIndex: number, totalNodes: number): CaseStageId {
  if (totalNodes <= 1) return 'contact';
  const ratio = nodeIndex / (totalNodes - 1);
  if (ratio < 0.18) return 'contact';
  if (ratio < 0.42) return 'trust';
  if (ratio < 0.62) return 'pressure';
  if (ratio < 0.84) return 'request';
  return 'review';
}
