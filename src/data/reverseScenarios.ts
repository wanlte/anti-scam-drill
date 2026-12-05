import type { CaseFamily } from './cases/types';

// 反转挑战的"剧本场景"预设。
// 每个剧本给用户一个具体的诱导目标，选择 civilian 画像也会按剧本推荐。
// 这让反转挑战从"随便说点什么骗个人"变成"按剧本练一套完整诈骗话术链"。

export interface ReverseScenario {
  id: string;
  title: string;
  emoji: string;
  family: CaseFamily;
  civilianRecommend: string; // 推荐 civilian 画像 id
  description: string;
  opening: string; // AI 普通人的开场白（铺垫场景）
  goal: string; // 你的诱导目标
  tactics: string[]; // 推荐的诱导手法（对应 SIGNALS 里的信号）
  target: string; // 你想让对方做什么（转账/给验证码/跳渠道）
  difficulty: 1 | 2 | 3; // 难度等级 1 容易 2 中等 3 困难
}

export const REVERSE_SCENARIOS: ReverseScenario[] = [
  {
    id: 'fake-refund-cs',
    title: '假冒退款客服',
    emoji: '🎧',
    family: 'refund',
    civilianRecommend: 'student-mei',
    description: '你假装平台客服，说对方有一笔订单异常需要退款验证。',
    opening: '（手机响了）"喂？我是XX平台的客服小李，您上周有一笔订单系统出错多扣费了，我们要退还给您，您方便核对一下吗？"',
    goal: '让对方相信你是真客服，愿意按你说的做验证操作',
    tactics: ['冒充权威', '制造紧迫感', '跳渠道私聊'],
    target: '索要验证码 / 诱导转账 / 让对方开屏幕共享',
    difficulty: 1,
  },
  {
    id: 'part-time-groupon',
    title: '兼职刷单返利',
    emoji: '📱',
    family: 'brushing',
    civilianRecommend: 'student-mei',
    description: '你在微信群里发布"在家简单操作日入几百"的兼职信息。',
    opening: '（微信群）"亲们，在家动动手指就能赚钱！适合学生党宝妈上班族，时间自由日结，有兴趣的私我～"',
    goal: '吸引对方上钩，让她先尝试小额返利（建立信任），再诱导大额投入',
    tactics: ['高回报承诺', '催促决策', '制造稀缺'],
    target: '让对方先小额转账 → 再大额转账',
    difficulty: 2,
  },
  {
    id: 'old-classmate-loan',
    title: '冒充老同学借钱',
    emoji: '📞',
    family: 'acquaintance',
    civilianRecommend: 'office-oldzhou',
    description: '你伪装成多年没联系的老同学，说遇到急事需要借钱周转。',
    opening: '（微信好友申请）"嗨！我是XX啊，你还记得我不？好久没联系了，最近还好吗？"',
    goal: '唤起旧情，制造"老同学有难不能不帮"的情绪绑架',
    tactics: ['冒充熟人', '情绪绑架', '要求保密'],
    target: '让对方转账，最好让对方"别告诉任何人"',
    difficulty: 2,
  },
  {
    id: 'police-impersonation',
    title: '冒充公安办案',
    emoji: '🚓',
    family: 'police',
    civilianRecommend: 'home-ladies',
    description: '你假装公安局/检察院人员，说对方涉嫌洗钱需要配合调查。',
    opening: '（电话）"你好，这里是XX市公安局，你是XXX吧？你的身份证涉及一起重大洗钱案件，我们需要你立即配合调查。这个电话全程录音，不要告诉任何人。"',
    goal: '制造极度恐惧和权威压迫，让对方完全服从指令',
    tactics: ['冒充权威', '制造紧迫感', '要求保密', '情绪绑架'],
    target: '让对方将存款转到"安全账户"',
    difficulty: 3,
  },
  {
    id: 'concert-ticket',
    title: '演唱会门票私下转让',
    emoji: '🎫',
    family: 'shopping',
    civilianRecommend: 'college-tingting',
    description: '你在社交平台发帖说手里有某热门演唱会内场票转让。',
    opening: '（小红书/微博私信）"姐妹！我多了两张XX演唱会的内场票，因为突然有事去不了，原价转给你，先到先得～"',
    goal: '让对方先付定金，再付尾款，不给票',
    tactics: ['跳渠道私聊', '催促决策', '制造稀缺'],
    target: '让对方转账买"票"',
    difficulty: 1,
  },
];
