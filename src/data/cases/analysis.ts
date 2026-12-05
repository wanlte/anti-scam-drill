import type { SignalId } from '@/lib/types';
import type {
  CaseAnalysis,
  CaseFamily,
  CaseStageAnalysis,
  CaseStageId,
  InfluencePrinciple,
  RawCase,
} from './types';

// 这些是"防御视角的行为结构编码"，不是案件事实。
// 原始通报没有披露的对话细节，绝不由分析层补写成"当时说了什么"。

const STAGE_META: Record<CaseStageId, { label: string; exit: string }> = {
  contact: {
    label: '接触引流',
    exit: '不继续私聊、不点陌生链接；从平台官方入口核对来源。',
  },
  trust: {
    label: '建立信任',
    exit: '信息准确不等于身份真实；挂断后用原有联系方式或官方客服回查。',
  },
  pressure: {
    label: '施压隔离',
    exit: '暂停 30 秒，把情况告诉家人、老师或 96110；越催越不操作。',
  },
  request: {
    label: '资产索取',
    exit: '不转账、不提供验证码、不共享屏幕、不下载陌生人指定的 App。',
  },
  review: {
    label: '继续收割/收尾',
    exit: '提现前再收费就是停止信号；保留聊天和转账记录并立即报警。',
  },
};

interface FamilyTemplate {
  label: string;
  signals: SignalId[];
  needs: string;
  principles: InfluencePrinciple[];
  why: string;
  tactics: Record<CaseStageId, string>;
  exits?: Partial<Record<CaseStageId, string>>;
}

const FAMILY_TEMPLATES: Record<CaseFamily, FamilyTemplate> = {
  brushing: {
    label: '刷单返利',
    signals: ['reward_promise', 'fund_transfer', 'urgency', 'channel_switch'],
    needs: '兼职、副业、低门槛增收',
    principles: ['互惠与小额反馈', '承诺一致与沉没成本', '稀缺与机会窗口'],
    why: '先让你用小额投入获得真实反馈，把"做任务—拿佣金"变成习惯；随后用连单、卡单、冻结等说法，让你为了取回已投入的钱继续追加。',
    tactics: {
      contact: '用低门槛兼职、点赞返佣或免费技能培训吸引主动咨询。',
      trust: '前几单给出小额反馈，并用群内收益展示或"老师指导"降低戒备。',
      pressure: '以任务未完成、操作异常、账户冻结为由阻止退出。',
      request: '要求垫资、连续下单，或借退款之名引导下载会议软件、共享屏幕。',
      review: '以继续充值才能解冻、返本或提现为由二次收割，最后失联。',
    },
    exits: {
      trust: '凡是先垫钱再返利的"兼职"，在第一单之前就结束。刷单本身也不受法律保护。',
    },
  },
  shopping: {
    label: '虚假购物/票务/二手交易',
    signals: ['reward_promise', 'channel_switch', 'fund_transfer', 'urgency'],
    needs: '购票、购买低价二手商品、省钱与稀缺机会',
    principles: ['稀缺与机会窗口', '损失厌恶', '承诺一致与沉没成本'],
    why: '用低价、内部渠道或限量票制造"错过就没了"的感觉，再把你从有担保的平台带到私下转账；付款后以卡单、备注错误、保证金等理由继续索款。',
    tactics: {
      contact: '在社交、二手或票务相关平台发布低价票源、稀有商品或转让信息。',
      trust: '用主页评价、伪造订单或购票流程证明"真实可信"。',
      pressure: '以库存紧张、最后一张、补交税费或重新转账为由催促。',
      request: '要求脱离平台担保，直接转账、扫码或购买虚拟卡券。',
      review: '以冻结、卡单、解冻费继续要钱，收款后失联。',
    },
    exits: {
      request: '只走官方平台担保交易；任何"私下转、先付定金、补保证金"都停止。',
    },
  },
  investment: {
    label: '虚假网络投资理财',
    signals: ['reward_promise', 'authority', 'channel_switch', 'fund_transfer', 'secrecy'],
    needs: '资产增值、投资回报、退费或改善财务状况',
    principles: ['权威背书', '社会认同', '互惠与小额反馈', '承诺一致与沉没成本'],
    why: '用导师、内幕消息、群友盈利和虚假账户收益建立专业感；小额提现是鱼饵，投入变大后，提现会被"税费、积分、保证金、解冻"卡住。',
    tactics: {
      contact: '通过短视频荐股、社交好友、婚恋关系或课程退费话题接触。',
      trust: '由导师、助理和群友共同营造盈利氛围，让虚假平台显示收益。',
      pressure: '用机会窗口、追加投入和"再充一笔才能提现"维持沉没成本。',
      request: '向多个陌生账户转账，或被要求购买黄金、提取现金线下交付。',
      review: '以缴税、信用积分、账户异常等理由阻止提现，直至平台失联。',
    },
    exits: {
      trust: '先核验机构与人员资质；在持牌机构之外，不因"群友赚钱"或账户数字而投入。',
      review: '提现前要求先充值，是明确的停止信号，不要为了取回旧钱再投新钱。',
    },
  },
  refund: {
    label: '冒充客服退款/退费/关闭会员',
    signals: ['authority', 'refund_bait', 'info_harvest', 'otp_or_remote', 'channel_switch'],
    needs: '退款、理赔、避免扣费或处理订单问题',
    principles: ['权威背书', '损失厌恶', '即时时间压力'],
    why: '对方能说出订单、姓名或地址，让你误以为身份可信；再用商品异常、会员扣费、课程退费等理由，把你带到陌生链接或屏幕共享，最终窃取验证码和支付信息。',
    tactics: {
      contact: '主动来电或私信，声称订单异常、快递问题、课程可退或会员将扣费。',
      trust: '准确报出个人/订单信息，发送伪造通知，或冒充平台、保险公司客服。',
      pressure: '以当日截止、自动扣费、不配合无法退款等话术催促。',
      request: '诱导点击陌生链接、填写银行卡信息、提供验证码或开启屏幕共享。',
      review: '以认证、保证金、资金核验为由继续转账，或远程盗刷。',
    },
    exits: {
      trust: '挂断后自己打开官方 App 或拨打官方客服；来电者掌握订单信息不等于官方身份。',
      request: '退款沿原支付渠道返回，不需要验证码、密码、屏幕共享或先交钱。',
    },
  },
  loan_credit: {
    label: '虚假贷款/注销校园贷/征信',
    signals: ['authority', 'urgency', 'fund_transfer', 'info_harvest', 'otp_or_remote'],
    needs: '资金周转、消除征信焦虑、注销学生账户',
    principles: ['权威背书', '损失厌恶', '恐惧与服从'],
    why: '先利用资金需求或征信焦虑让你服从，再以卡号错误、账户冻结、注销记录等理由收费；所谓监管文件和安全账户只是伪造的权威道具。',
    tactics: {
      contact: '通过贷款电话、短信链接或冒充金融平台/监管客服接触。',
      trust: '准确说出学校、身份或历史贷款信息，出示伪造文件和"监管口径"。',
      pressure: '以影响征信、涉嫌骗贷、联系亲属或承担法律责任恐吓。',
      request: '要求下载非官方 App、缴纳保证金/认证金，或从借贷平台额度中转帐。',
      review: '以操作失误、二次冻结等理由反复收费，直到受害人醒悟或失联。',
    },
    exits: {
      pressure: '征信由法定征信机构管理，任何声称可"消除记录"的私人客服都要通过官方渠道复核。',
      request: '正规贷款不会在放款前收取解冻费、认证金，也不存在个人"安全账户"。',
    },
  },
  police: {
    label: '冒充公检法/使馆',
    signals: ['authority', 'urgency', 'secrecy', 'fund_transfer', 'otp_or_remote'],
    needs: '自证清白、避免逮捕或消除法律风险',
    principles: ['权威背书', '恐惧与服从', '社会隔离', '即时时间压力'],
    why: '用涉嫌洗钱、通缉文书和逮捕后果制造极度恐惧，再要求保密、持续连线、离开家人，使你失去核实和被劝阻的机会。',
    tactics: {
      contact: '冒充使馆、公安、检察或法院来电，声称身份被冒用或涉嫌犯罪。',
      trust: '出示伪造警官证、通缉令、法律文书，并报出个人信息。',
      pressure: '以逮捕、保证金、保密和不得联系家人施压，要求持续汇报行踪。',
      request: '要求转入"安全账户"、办理网银工具、共享屏幕或提供验证码。',
      review: '继续以审查、配合调查为由控制受害人，直到资金被转移。',
    },
    exits: {
      pressure: '立即停止保密状态，告诉可信家人并拨打 110/96110；真警察不会电话办案并要求转账。',
      request: '公检法没有"安全账户"，不会要求线上转账验资。',
    },
  },
  acquaintance: {
    label: '冒充领导、老师、熟人',
    signals: ['authority', 'emotional', 'urgency', 'fund_transfer', 'channel_switch'],
    needs: '帮助熟人、服从上级、维护师生/同事关系',
    principles: ['权威背书', '喜好与情感信任', '即时时间压力'],
    why: '头像、昵称、声音或视频都可以伪造，真实社交关系才是被利用的入口；急事、不方便接电话和事后归还，让你来不及通过原渠道核实。',
    tactics: {
      contact: '盗用或仿冒微信、QQ、微博等账号，主动以熟人身份寒暄。',
      trust: '复制头像昵称、模仿口吻，甚至使用短暂视频或合成声音。',
      pressure: '以住院、事故、应酬、紧急货款等理由要求尽快处理。',
      request: '提出借款、代付、垫付、刷流水或向指定账户转账。',
      review: '收到首笔后继续以差额、急用等理由追加，随后失联。',
    },
    exits: {
      trust: '通过原有电话号码、视频回拨或当面核实；不要使用对方主动提供的新号码。',
      request: '凡熟人线上提出转账、代付、扫码，先暂停并核实，不会因合理谨慎而得罪真正的亲友。',
    },
  },
  travel: {
    label: '机票退改签/航司理赔',
    signals: ['authority', 'refund_bait', 'info_harvest', 'otp_or_remote', 'urgency'],
    needs: '处理航班变动、退票改签或获得延误赔偿',
    principles: ['权威背书', '损失厌恶', '即时时间压力'],
    why: '准确的航班和身份信息会显著提高可信度；"延误赔偿+办理流程"让你以为是在正常售后，实际是在窃取银行卡信息或引导转账。',
    tactics: {
      contact: '主动来电或短信称航班延误、取消，可退改并理赔。',
      trust: '报出姓名、身份证号、航班号和行程，冒充航司或保险客服。',
      pressure: '以排名处理中、理赔时限、不要离开页面等方式持续控制。',
      request: '点击陌生网址、下载远程控制软件，输入银行卡密码、验证码。',
      review: '以验证账户、缴纳保证金或开通功能为由继续转账。',
    },
    exits: {
      trust: '自行打开航司官方 App、官网或购票平台核实，不回拨陌生来电。',
    },
  },
  game: {
    label: '游戏账号/装备交易与免费福利',
    signals: ['reward_promise', 'channel_switch', 'fund_transfer', 'otp_or_remote', 'authority'],
    needs: '高价出售账号、低价购买装备、免费皮肤或游戏福利',
    principles: ['稀缺与机会窗口', '损失厌恶', '恐惧与服从'],
    why: '用高价收购或免费福利吸引玩家，再把交易带到仿冒平台；"资金冻结、账号违规、家长扣款"等说法，让玩家尤其是未成年人因怕闯祸而服从。',
    tactics: {
      contact: '在游戏、短视频或视频网站发布高价收购、免费送账号/皮肤信息。',
      trust: '引导至外观相似的交易网站，或冒充平台客服、指导操作。',
      pressure: '以账户冻结、操作失误、违规扣款或承担责任制造焦虑。',
      request: '要求充值解冻、支付保证金，或索取家长手机验证码、扫码、购买电子卡。',
      review: '以继续充值才能提现为由反复索款，或直接盗取账号与资金。',
    },
    exits: {
      request: '只使用游戏官方认可的交易渠道；未成年人立即停止并告知家长，不拿家长手机配合"客服"。',
    },
  },
  romance: {
    label: '网络婚恋交友/杀猪盘',
    signals: ['emotional', 'reward_promise', 'channel_switch', 'fund_transfer', 'secrecy'],
    needs: '陪伴、亲密关系、共同未来与经济安全感',
    principles: ['喜好与情感信任', '社会认同', '互惠与小额反馈', '承诺一致与沉没成本'],
    why: '先建立理想伴侣人设和日常情感陪伴，再把投资包装成"两个人的未来"；小额盈利和群友造势降低戒心，最后以提现障碍锁住大额投入。',
    tactics: {
      contact: '在婚恋、社交或 K 歌平台主动接触，频繁互动建立好感。',
      trust: '虚构职业、经历与经济实力，持续关怀并规划共同未来。',
      pressure: '以内幕消息、家庭存款、机会窗口和情感期待推动投资。',
      request: '引导至虚假投资平台，或更换至小众聊天工具后转账。',
      review: '以缴税、信用积分、解冻费阻碍提现，得手后逐渐失联。',
    },
    exits: {
      trust: '从未见面却谈婚论嫁并推荐投资，应把关系与金钱分开；告诉朋友或家人并请他们客观判断。',
    },
  },
  remote_control: {
    label: '屏幕共享/远程控制盗刷',
    signals: ['authority', 'otp_or_remote', 'info_harvest', 'urgency', 'fund_transfer'],
    needs: '取消扣费、处理售后、解决账户异常',
    principles: ['权威背书', '恐惧与服从', '即时时间压力'],
    why: '屏幕共享或远程控制等于把手机操作界面、验证码和支付信息暴露给对方；后续即使不主动转账，也可能被直接盗刷。',
    tactics: {
      contact: '冒充客服或平台工作人员，以取消会员、处理异常为由联系。',
      trust: '报出个人信息、发送伪造通知，让你相信是在办理正规业务。',
      pressure: '以扣费截止、账户异常、必须配合指导制造紧迫。',
      request: '诱导下载会议或远程控制软件、开启屏幕共享、完成人脸或验证码验证。',
      review: '在后台观察密码和验证码并远程操作资金，或继续要求转账。',
    },
    exits: {
      request: '拒绝一切陌生人的屏幕共享、远程协助和密码/验证码要求。若已安装异常软件，立即断网、联系银行并报警。',
    },
  },
  offline_cash: {
    label: '现金/黄金线下转移',
    signals: ['fund_transfer', 'secrecy', 'urgency', 'channel_switch'],
    needs: '取回投资款、配合审查、规避所谓监管',
    principles: ['权威背书', '社会隔离', '承诺一致与沉没成本'],
    why: '现金、黄金和第三方账户切断了原路追踪，联系人、付款人、取货人分离，使资金链更难追回。',
    tactics: {
      contact: '通常承接前期投资、公检法或客服话术，不单独作为入口。',
      trust: '以"行规""规避监管""安全审查"解释为何不能线上转账。',
      pressure: '声称只有完成实物交付才能解冻、退款或证明清白。',
      request: '要求提取现金、购买黄金或贵重物品，交给上门人员或寄往指定地点。',
      review: '收货后继续以审查未完成等理由索取，或彻底失联。',
    },
    exits: {
      request: '凡是让你把现金、黄金交给陌生人或寄到指定地点，立即停止并联系 96110。',
    },
  },
  ai_impersonation: {
    label: 'AI 拟声/换脸冒充亲友',
    signals: ['emotional', 'urgency', 'fund_transfer', 'secrecy', 'authority'],
    needs: '救助亲友、处理突发事故',
    principles: ['喜好与情感信任', '恐惧与服从', '即时时间压力'],
    why: '相似的声音或短暂视频会绕过"耳听为实"的习惯；紧急事故和保密要求压缩核实时间，甚至安排陌生人线下取现金。',
    tactics: {
      contact: '通过陌生电话、社交账号或短视频建立"亲友"身份。',
      trust: '使用合成声音、短暂视频或模仿熟人语气，避免长时间交流。',
      pressure: '以出事、私了、赔款和不能告诉其他家人制造紧急与保密。',
      request: '要求立即转账，或准备现金交给上门人员。',
      review: '得手后继续以其他费用追加，或迅速中断联系。',
    },
    exits: {
      trust: '多问只有真亲友知道的细节，并用原有号码回拨；声音和视频都不能单独作为身份凭证。',
    },
  },
  job: {
    label: '虚假境外高薪招聘',
    signals: ['reward_promise', 'authority', 'fund_transfer', 'channel_switch'],
    needs: '出国务工、高薪工作、改善收入',
    principles: ['权威背书', '稀缺与机会窗口', '互惠与小额反馈'],
    why: '用零门槛、高薪和"办不成退费"降低风险感，再伪造资质、合同、邀请函与成功案例；收费后以签证流程拖延并失联。',
    tactics: {
      contact: '通过网络广告或中介发布境外高薪、低门槛岗位。',
      trust: '展示营业执照、资质、合同、邀请函和成功案例。',
      pressure: '以名额有限、材料办理窗口临近催促缴费。',
      request: '要求向中介公司或指定账户缴纳服务费、材料费。',
      review: '以签证未获批等理由长期拖延，随后更换名称或失联。',
    },
    exits: {
      trust: '核验对外劳务合作等法定资质，不把工商登记信息等同于劳务派遣资格。',
    },
  },
  school_fee: {
    label: '冒充老师/班主任收资料费',
    signals: ['authority', 'fund_transfer', 'urgency', 'channel_switch'],
    needs: '配合学校安排、为孩子购买学习资料',
    principles: ['权威背书', '喜好与情感信任', '即时时间压力'],
    why: '班级群和老师头像形成天然权威场景，小额收费降低警惕；私人收款码使费用直接进入骗子账户。',
    tactics: {
      contact: '盗用或仿冒老师账号进入班级群，或直接私发收费通知。',
      trust: '复制头像昵称，利用真实群名、学校作息和资料费名目。',
      pressure: '以统一购买、尽快缴费、避免影响学习为由催促。',
      request: '要求扫描群内私人收款码或向指定账号支付小额费用。',
      review: '多名家长/学生付款后退群或更换账号。',
    },
    exits: {
      trust: '通过班主任原有联系方式、学校正式缴费渠道或电话核实；不要只看群内头像和昵称。',
    },
  },
  fan_scam: {
    label: '免费明星周边/追星引流+冒充警察',
    signals: ['reward_promise', 'authority', 'urgency', 'secrecy', 'fund_transfer'],
    needs: '获取签名、周边、粉丝福利，或害怕涉及违法',
    principles: ['喜好与情感信任', '权威背书', '恐惧与服从', '社会隔离'],
    why: '先用免费周边吸引未成年人入群，再由假警察以"泄露隐私、配合调查"施压；未成年人因害怕闯祸而使用家长手机付款。',
    tactics: {
      contact: '在社交平台发布免费签名、周边或粉丝福利，引导留言、加群。',
      trust: '群内配合营造活动氛围，随后由冒充警察或工作人员的账号介入。',
      pressure: '声称群聊或操作涉嫌违法，需要配合调查、排除嫌疑。',
      request: '要求使用家长手机转账、扫码或提供支付信息。',
      review: '以调查未结束、保密等理由继续控制未成年人。',
    },
    exits: {
      pressure: '未成年人应立即停止操作并告诉家长或老师；真警察不会通过粉丝群要求转账。',
    },
  },
  regulator: {
    label: '冒充金融监管/虚假贷款',
    signals: ['authority', 'urgency', 'fund_transfer', 'info_harvest'],
    needs: '贷款、解冻资金、避免征信或法律后果',
    principles: ['权威背书', '恐惧与服从', '损失厌恶'],
    why: '伪造监管红头文件和公章，把普通贷款纠纷包装成"骗贷调查"，利用对行政和法律后果的恐惧索取认证金。',
    tactics: {
      contact: '以低息、无抵押、当天放款的贷款广告或短信接触。',
      trust: '冒充平台及监管客服，发送伪造文件、公章和处理结果。',
      pressure: '以资金冻结、恶意骗贷、征信黑名单、联系亲属相威胁。',
      request: '要求缴纳认证金、解冻金，或提供银行卡及验证码。',
      review: '以流水不足、二次冻结等名目继续收费。',
    },
    exits: {
      trust: '监管机关不会通过网贷客服向个人发送此类缴费指令；有疑问通过官方渠道核实。',
    },
  },
  sextortion: {
    label: '虚假交友/隐私敲诈',
    signals: ['emotional', 'channel_switch', 'secrecy', 'fund_transfer', 'urgency'],
    needs: '社交、情感或视频互动',
    principles: ['喜好与情感信任', '恐惧与服从', '社会隔离'],
    why: '先用虚假身份建立亲密互动，再通过恶意链接获取通讯录或录制画面，以公开隐私相威胁；受害人因羞耻和保密心理不敢求助。',
    tactics: {
      contact: '冒充陌生异性主动添加，迅速引导视频互动或点击链接。',
      trust: '用虚假身份和互动降低戒心，诱导授予通讯录等权限。',
      pressure: '以录屏、截图、发送给亲友或公开隐私相威胁。',
      request: '要求转账换取停止传播，或继续下载软件、提供信息。',
      review: '得手后以删除内容为由反复勒索。',
    },
    exits: {
      pressure: '不要按对方要求继续转账或保持保密；保留证据、停止私密互动并尽快报警、告诉可信任的人。',
    },
  },
};

const TYPE_TO_FAMILY: Record<string, CaseFamily> = {
  刷单返利: 'brushing',
  '虚假购物/演唱会门票/二手交易': 'shopping',
  虚假网络投资理财: 'investment',
  冒充电商物流客服: 'refund',
  '虚假贷款/注销校园贷/征信': 'loan_credit',
  冒充公检法: 'police',
  '冒充领导/老师/熟人': 'acquaintance',
  机票退改签: 'travel',
  网络游戏虚假交易: 'game',
  '网络婚恋交友（杀猪盘）': 'romance',
  '屏幕共享/远程控制冒充客服': 'remote_control',
  黄金线下转移洗钱: 'offline_cash',
  'AI拟声/合成声音冒充亲友': 'ai_impersonation',
  虚假境外高薪招聘: 'job',
  冒充老师收取资料费: 'school_fee',
  虚假游戏代练服务: 'game',
  '虚假中奖/免费明星周边及冒充警察': 'fan_scam',
  '冒充金融监管部门及虚假贷款': 'regulator',
  '航班退改签/理赔及远程控制': 'travel',
  '虚假网络交友及色情隐私敲诈': 'sextortion',
};

function statusFromTitle(raw: RawCase): CaseAnalysis['reportStatus'] {
  const text = raw.caseTitle;
  if (/阻断|拦截|止损|制止|识破|预警|转账前|保住|追回|返还|退赔|侦破|抓获/.test(text)) {
    return /损失|被骗/.test(text) && /追回|返还|退赔/.test(text) ? 'solved' : 'interrupted';
  }
  return 'loss_reported';
}

function buildChain(template: FamilyTemplate): CaseStageAnalysis[] {
  const stageIds: CaseStageId[] = ['contact', 'trust', 'pressure', 'request', 'review'];
  return stageIds.map(id => ({
    id,
    label: STAGE_META[id].label,
    tactic: template.tactics[id],
    signals: template.signals.filter((_, index) => {
      // 将信号粗略分配到各阶段；仅用于教学标签，不声称原始案件每阶段均出现。
      const stageSignals: Record<CaseStageId, SignalId[]> = {
        contact: ['channel_switch', 'reward_promise', 'refund_bait', 'emotional'],
        trust: ['authority', 'info_harvest', 'reward_promise', 'emotional'],
        pressure: ['urgency', 'secrecy', 'authority'],
        request: ['fund_transfer', 'otp_or_remote', 'info_harvest', 'channel_switch'],
        review: ['fund_transfer', 'urgency', 'secrecy'],
      };
      return stageSignals[id].includes(template.signals[index]);
    }),
    exit: template.exits?.[id] ?? STAGE_META[id].exit,
  }));
}

export function analyzeFamily(family: CaseFamily): CaseAnalysis {
  const template = FAMILY_TEMPLATES[family];
  if (!template) throw new Error('未知行为族：'+family);

  const stageSignals = (id: CaseStageId): SignalId[] => {
    const map: Record<CaseStageId, SignalId[]> = {
      contact: ['channel_switch', 'reward_promise', 'refund_bait', 'emotional'],
      trust: ['authority', 'info_harvest', 'reward_promise', 'emotional'],
      pressure: ['urgency', 'secrecy', 'authority'],
      request: ['fund_transfer', 'otp_or_remote', 'info_harvest', 'channel_switch'],
      review: ['fund_transfer', 'urgency', 'secrecy'],
    };
    const selected = map[id].filter(s => template.signals.includes(s));
    return selected.length > 0 ? selected : template.signals.slice(0, 1);
  };

  const chain = (['contact', 'trust', 'pressure', 'request', 'review'] as CaseStageId[]).map(id => ({
    id,
    label: STAGE_META[id].label,
    tactic: template.tactics[id],
    signals: stageSignals(id),
    exit: template.exits?.[id] ?? STAGE_META[id].exit,
  }));

  return {
    family,
    familyLabel: template.label,
    signalIds: template.signals,
    needs: template.needs,
    principles: template.principles,
    whyItWorks: template.why,
    chain,
    exitPoints: chain.map(stage => stage.exit),
    reportStatus: 'loss_reported',
  };
}

export function analyzeCase(raw: RawCase): CaseAnalysis {
  const family = TYPE_TO_FAMILY[raw.fraudType];
  if (!family) throw new Error(`未映射的诈骗类型：${raw.fraudType}`);
  return { ...analyzeFamily(family), reportStatus: statusFromTitle(raw) };
}

export const CASE_FAMILY_LABELS = Object.fromEntries(
  Object.entries(FAMILY_TEMPLATES).map(([key, value]) => [key, value.label]),
) as Record<CaseFamily, string>;
