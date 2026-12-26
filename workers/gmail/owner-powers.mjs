// 六个「有推动力」的功能（xia 2026-12-12 和 ChatGPT 讨论定的，赞同它最后一条回复的第四部分）。
// 原话方向：不要「法律说说而已」的义务，要「法律给业主的强制手段」——法院命令、有执行权的州机构、
// 董事会不做业主就能自己做、达到票数就直接生效。名字直接说要干成的事，不叫 petition。
//
// 每个州一条，五个字段（ChatGPT 提的：Trigger / Mandatory action / Deadline / Enforcement / Consequence），
// 浮层里用业主看得懂的话陈列。只写 2026-12-12 核对过条文（官方或全文镜像）的州：
//   reverse-rule   加州 Civil Code §4365；弗吉尼亚 Code §55.1-1819（Property Owners' Association Act）
//   hold-meeting   北卡 G.S. 55A-7-03（非营利公司法，HOA 多为非营利公司）；得州 Property Code §209.014
//   hold-election  得州 Property Code §209.014；加州 Civil Code §5145
//   reject-budget  华盛顿 RCW 64.90.525；科罗拉多 C.R.S. §38-33.3-303(4)；犹他 Code §57-8a-215
//   hoa-audit      康涅狄格 Public Act 26-31 §1（2026-10-01 生效；20% 票数、CPA 欺诈意见、高等法院、申请人付费）
//   binding-order  亚利桑那 A.R.S. §32-2199.01 / .02；内华达 NRS 116.760 / 116.785
//                  亚利桑那申诉费（2026-12-13 核对）：州房地产局现行申请表 Rev. 08/2026 第 2 页写 1–4 项
//                  $800 / $1,600 / $2,400 / $3,000，同局 HOA 页面仍写每项 $500。两处不一致，所以不报单一数字、
//                  不用单价乘项数：照抄表上的金额，说明页面不同，请业主付款前向州里确认。见 ARIZONA_PETITION。
//                  内华达期限：NRS 116.760(1) 和 Form 530（Rev. 4/25/2025）都写「发现或理应发现违规后 1 年内」。
// ChatGPT 说内华达罚款最高 $5,000，条文写的是每项不超过 $1,000——所以浮层不写金额，只说「可以罚款」。
// 其它州不编条文号：general 说大意，并说清要核对章程和州法。
//
// 前五个走现成的联名信流程 [FG-SM]（邻居用邮件签名、我们投递、14 天没书面答复发跟进信），
// 主题、正文格式和 financial-obligations 一样，special-meeting.mjs 照常解析。
// binding-order 发 [FG-BO]，binding-order.mjs 回一份申请材料包。FretGone 不能下命令，只帮业主去申请。

import { OFFICES } from './state-offices.mjs';
import { MEETING_STATES } from './special-meeting-states.mjs';

export const POWER_STATES = MEETING_STATES;

/** 五个字段在浮层里的标题。 */
export const FIELD_LABELS = {
  trigger: 'What starts it',
  action: 'What the HOA must do',
  deadline: 'Deadline',
  enforcement: "If the board won't",
  consequence: 'What you get',
};
/** 找州部门的功能：动作是业主自己做的，不是协会（2026-12-21 看页面时发现标反了）。 */
export const AGENCY_LABELS = {
  trigger: 'What it covers',
  action: 'What you do',
  deadline: 'Time limits',
  enforcement: 'What the office can do',
  consequence: 'What else can follow',
};

import { NONPROFIT_MEETING } from './court-meeting.mjs';

const courtLine = 'You can ask a court to order it. See Injunctive relief.';

/**
 * 亚利桑那 HOA 申诉：现行表格和费用。浮层（owner-powers）和材料包邮件（binding-order）都从这里取，改一处两处同步。
 * fees 照抄表格上的金额（第 n 项 = n 个事项的总价），不要改成单价乘项数——四项是 $3,000，不是 $3,200。
 * 州里改表时：换 formUrl / formRev / fees，再核对 HOA 页面的写法（pageFee）。
 */
export const ARIZONA_PETITION = {
  formUrl: 'https://azre.gov/sites/default/files/2026-08/HOA%20Petition%20Request%20Form.pdf',
  formRev: '08/2026',
  pageUrl: 'https://azre.gov/hoa',
  fees: ['$800', '$1,600', '$2,400', '$3,000'],
  pageFee: '$500 per issue',
  maxIssues: 4,
};

/** 「1 issue $800, 2 issues $1,600, …」——表上写的总价。 */
export const arizonaFeeList = () =>
  ARIZONA_PETITION.fees.map((fee, i) => `${i + 1} issue${i ? 's' : ''} ${fee}`).join(', ');

/** 表格和页面金额不一致时给业主的一句话（浮层和邮件共用）。 */
export const arizonaFeeNote = () =>
  `The Department's current petition form (Rev. ${ARIZONA_PETITION.formRev}) lists the total filing fee as ${arizonaFeeList()}. Its HOA page still says ${ARIZONA_PETITION.pageFee}. Confirm the fee with the Department before you pay.`;

/**
 * @typedef {{ trigger: string, action: string, deadline: string, enforcement: string, consequence: string }} Mechanism
 * @typedef {{ cite?: string, scope?: string, mechanism: Mechanism, tip?: string }} StateRule
 * @typedef {{ id: string, label: string, text: string, cite?: string }} Ask
 */

/** @type {Record<string, any>} */
export const POWERS = {
  'reverse-rule': {
    id: 'reverse-rule',
    flow: 'reverse_rule',
    title: 'Make your HOA reverse a rule',
    blurb: "Did the board pass a rule owners don't want? In some states, enough owners can force a vote that reverses it.",
    mode: 'letter',
    extraField: { key: 'rule', label: 'The rule to reverse (what it says, and when owners were told)' },
    states: {
      California: {
        cite: 'Civil Code §4365',
        mechanism: {
          trigger: 'Owners of at least 5% of the homes sign a written request. It must reach the HOA within 30 days after the HOA gave notice of the rule change.',
          action: 'Hold a vote of the members on reversing the rule.',
          deadline: 'The vote is held 35 to 90 days after the HOA receives the request. The board announces the result within 15 days after voting closes.',
          enforcement: courtLine,
          consequence: 'A majority of a quorum of members reverses the rule (or more, if your documents say so). The board cannot adopt the same rule again for one year.',
        },
        tip: 'Collecting these signatures is a proper reason to see the membership list, so the HOA cannot refuse it for that reason. Emergency rules are not covered.',
        asks: [
          { id: 'vote', label: 'Hold the vote', text: 'Hold a member vote on reversing the rule change described below', cite: 'Civil Code §4365' },
          { id: 'result', label: 'Announce the result', text: 'Give owners general notice of the result within 15 days after voting closes', cite: 'Civil Code §4365' },
          { id: 'list', label: 'Share the member list', text: 'Let us inspect or copy the membership list to collect signatures for this vote', cite: 'Civil Code §4365' },
        ],
      },
      Virginia: {
        cite: 'Code of Virginia §55.1-1819',
        scope: "For HOAs under Virginia's Property Owners' Association Act.",
        mechanism: {
          trigger: 'Owners call a special meeting of the members under your bylaws.',
          action: 'Put the rule to a vote at that meeting.',
          deadline: 'Set by your bylaws for calling a special meeting.',
          enforcement: courtLine,
          consequence: 'A majority of the votes cast at the meeting can repeal or amend any rule the board adopted.',
        },
        asks: [
          { id: 'meeting', label: 'Call the special meeting', text: 'Call a special meeting of the members to vote on repealing or amending the board rule described below', cite: 'Code of Virginia §55.1-1819' },
          { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the meeting and the rule to be voted on, as the bylaws require' },
        ],
      },
    },
    general: {
      intro: 'Some states, and many bylaws, let owners call a meeting and vote to repeal a rule the board adopted. Check your governing documents and state law before you rely on it. To change the governing documents themselves, use Amend the rules.',
      asks: [
        { id: 'meeting', label: 'Call a meeting to vote', text: 'Call a meeting of the members to vote on repealing the board rule described below' },
        { id: 'pause', label: 'Pause enforcement', text: 'Do not enforce the rule until owners have voted on it' },
      ],
    },
  },

  'hold-meeting': {
    id: 'hold-meeting',
    flow: 'hold_meeting',
    title: 'Make your HOA hold a meeting',
    blurb: 'No annual meeting in over a year? The law can require one, and a court can set it.',
    mode: 'letter',
    states: {
      ...NONPROFIT_MEETING,
      // 805 ILCS 105/107.05(b)（2026-12-19 读自 ilga.gov 原文）
      Illinois: {
        cite: '805 ILCS 105/107.05(b)',
        scope: 'For HOAs set up as not-for-profit corporations, as most are.',
        mechanism: {
          trigger: 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one, and, after a written request to the president, no meeting notice goes out within 60 days.',
          action: 'Hold the meeting.',
          deadline: '60 days after your written request to the president for notice to go out.',
          enforcement: 'Any member entitled to vote can apply to the circuit court of the county of the registered office or principal place of business.',
          consequence: 'The court can order the meeting, fix its time and place, and issue other orders needed to hold it.',
        },
        asks: [
          { id: 'annual', label: 'Hold the overdue annual meeting', text: 'Deliver notice of the overdue annual meeting of the members within 60 days of this request to the president', cite: '805 ILCS 105/107.05(b)' },
          { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the meeting as the bylaws require' },
        ],
      },
      // A.R.S. §10-3703（2026-12-19 读过原文：azleg.gov）
      'Arizona': {
        cite: 'A.R.S. §10-3703',
        scope: 'For HOAs set up as nonprofit corporations, as most are.',
        mechanism: {
          trigger: 'No annual meeting within 15 months after the last one.',
          action: 'Hold the meeting.',
          deadline: 'If it does not, a member can ask the court to order it.',
          enforcement: 'Any member can ask the court of the county of the principal office, which may summarily order the meeting.',
          consequence: 'The court may order the HOA to pay your costs, including reasonable attorney fees.',
        },
        asks: [
          { id: 'annual', label: 'Hold the overdue meeting', text: 'Call and hold the overdue annual meeting of the members', cite: 'A.R.S. §10-3703' },
          { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the meeting as the bylaws require' },
        ],
      },
      // 8 Del. C. §215(d)（2026-12-19 读过原文：delcode.delaware.gov）。nonstock corporation，多数协会就是。
      'Delaware': {
        cite: '8 Del. C. §215(d)',
        scope: 'For HOAs set up as nonstock corporations, as most are.',
        mechanism: {
          trigger: 'The election of the governing body was not held on the day the bylaws set.',
          action: 'Hold the election as soon as convenient.',
          deadline: 'If it does not, a member can ask the court to order it.',
          enforcement: 'Any member can ask the Court of Chancery, which may summarily order the election.',
          consequence: 'At a court ordered election, whoever attends in person or by proxy is a quorum, whatever the bylaws say.',
        },
        asks: [
          { id: 'annual', label: 'Hold the overdue election', text: 'Call and hold the overdue election of the governing body', cite: '8 Del. C. §215(d)' },
          { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the meeting as the bylaws require' },
        ],
      },
      // MCL §450.2402（2026-12-19 读过原文：legislature.mi.gov）
      'Michigan': {
        cite: 'MCL §450.2402',
        scope: 'For HOAs set up as nonprofit corporations, as most are.',
        mechanism: {
          trigger: 'The annual meeting was not held for 90 days after its set date, or, with no date set, within 15 months after the last one.',
          action: 'Hold the meeting.',
          deadline: 'If it does not, a member can ask the court to order it.',
          enforcement: 'Any member can ask the circuit court, which may summarily order the meeting.',
          consequence: 'At a court ordered meeting, the members present in person or by proxy are a quorum.',
        },
        asks: [
          { id: 'annual', label: 'Hold the overdue meeting', text: 'Call and hold the overdue annual meeting of the members', cite: 'MCL §450.2402' },
          { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the meeting as the bylaws require' },
        ],
      },
      // Minn. Stat. §317A.434（2026-12-19 读过原文：revisor.mn.gov）
      'Minnesota': {
        cite: 'Minn. Stat. §317A.434',
        scope: 'For HOAs set up as nonprofit corporations, as most are.',
        mechanism: {
          trigger: 'No meeting within the earlier of six months after the fiscal year ends or 15 months after the last meeting.',
          action: 'Hold the meeting.',
          deadline: 'If it does not, a member can ask the court to order it.',
          enforcement: 'Members can ask the district court. It takes at least 50 members or ten percent of the voting members, whichever is less.',
          consequence: 'The court may set the quorum and may order the HOA to pay costs, including reasonable attorney fees.',
        },
        asks: [
          { id: 'annual', label: 'Hold the overdue meeting', text: 'Call and hold the overdue annual meeting of the members', cite: 'Minn. Stat. §317A.434' },
          { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the meeting as the bylaws require' },
        ],
      },
      // RSMo §355.241（2026-12-19 读过原文：revisor.mo.gov）
      'Missouri': {
        cite: 'RSMo §355.241',
        scope: 'For HOAs set up as nonprofit corporations, as most are.',
        mechanism: {
          trigger: 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one.',
          action: 'Hold the meeting.',
          deadline: 'If it does not, a member can ask the court to order it.',
          enforcement: 'Any member can ask the circuit court, which may summarily order the meeting.',
          consequence: 'The court may set the quorum and may order the HOA to pay costs, including reasonable counsel fees.',
        },
        asks: [
          { id: 'annual', label: 'Hold the overdue meeting', text: 'Call and hold the overdue annual meeting of the members', cite: 'RSMo §355.241' },
          { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the meeting as the bylaws require' },
        ],
      },
      // ORS 65.207（2026-12-19 读过原文：oregonlegislature.gov）
      'Oregon': {
        cite: 'ORS 65.207',
        scope: 'For HOAs set up as nonprofit corporations, as most are.',
        mechanism: {
          trigger: 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one.',
          action: 'Hold the meeting.',
          deadline: 'If it does not, a member can ask the court to order it.',
          enforcement: 'Any member can ask the circuit court, which may summarily order the meeting.',
          consequence: 'The court may set the quorum. It may award attorney fees to whichever side prevails.',
        },
        asks: [
          { id: 'annual', label: 'Hold the overdue meeting', text: 'Call and hold the overdue annual meeting of the members', cite: 'ORS 65.207' },
          { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the meeting as the bylaws require' },
        ],
      },
      // S.C. Code §33-31-703（2026-12-19 读过原文：scstatehouse.gov）
      'South Carolina': {
        cite: 'S.C. Code §33-31-703',
        scope: 'For HOAs set up as nonprofit corporations, as most are.',
        mechanism: {
          trigger: 'No annual meeting within the earlier of six months after the fiscal year ends or 15 months after the last one.',
          action: 'Hold the meeting.',
          deadline: 'If it does not, a member can ask the court to order it.',
          enforcement: 'Any member can ask the court of common pleas, which may summarily order the meeting.',
          consequence: 'The court may set the quorum and may order the HOA to pay costs, including reasonable counsel fees.',
        },
        asks: [
          { id: 'annual', label: 'Hold the overdue meeting', text: 'Call and hold the overdue annual meeting of the members', cite: 'S.C. Code §33-31-703' },
          { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the meeting as the bylaws require' },
        ],
      },
      // Utah Code §16-6a-703（2026-12-19 读过原文：le.utah.gov）
      'Utah': {
        cite: 'Utah Code §16-6a-703',
        scope: 'For HOAs set up as nonprofit corporations, as most are.',
        mechanism: {
          trigger: 'The annual meeting was required and was not held within 15 months after the last one.',
          action: 'Hold the meeting.',
          deadline: 'If it does not, a member can ask the court to order it.',
          enforcement: 'A voting member can petition the court, which may summarily order the meeting.',
          consequence: 'The court may set the quorum or direct that the votes present are a quorum.',
        },
        asks: [
          { id: 'annual', label: 'Hold the overdue meeting', text: 'Call and hold the overdue annual meeting of the members', cite: 'Utah Code §16-6a-703' },
          { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the meeting as the bylaws require' },
        ],
      },
      // Va. Code §13.1-840（2026-12-19 读过原文：law.lis.virginia.gov）
      'Virginia': {
        cite: 'Va. Code §13.1-840',
        scope: 'For HOAs set up as nonprofit corporations, as most are.',
        mechanism: {
          trigger: 'No annual meeting within 15 months after the last one.',
          action: 'Hold the meeting.',
          deadline: 'If it does not, a member can ask the court to order it.',
          enforcement: 'A member entitled to take part can petition the circuit court, which may order the meeting after notice to the HOA.',
          consequence: 'The court can fix the time, place, record date and notice of the meeting.',
        },
        asks: [
          { id: 'annual', label: 'Hold the overdue meeting', text: 'Call and hold the overdue annual meeting of the members', cite: 'Va. Code §13.1-840' },
          { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the meeting as the bylaws require' },
        ],
      },
      // RCW 24.03A.400（2026-12-19 读过原文：app.leg.wa.gov）
      'Washington': {
        cite: 'RCW 24.03A.400',
        scope: 'For HOAs set up as nonprofit corporations, as most are.',
        mechanism: {
          trigger: 'No annual meeting within 18 months after the last one.',
          action: 'Hold the meeting.',
          deadline: 'If it does not, a member can ask the court to order it.',
          enforcement: 'A member entitled to take part can ask the court to order the meeting.',
          consequence: 'The court may set the quorum or direct that the votes present are a quorum.',
        },
        asks: [
          { id: 'annual', label: 'Hold the overdue meeting', text: 'Call and hold the overdue annual meeting of the members', cite: 'RCW 24.03A.400' },
          { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the meeting as the bylaws require' },
        ],
      },
      // Cal. Corp. Code §7510(b)(c)(d)（2026-12-19 读自 leginfo 原文）：一名成员即可申请，到场多少算足法定人数。
      California: {
        cite: 'Corp. Code §7510',
        scope: 'For HOAs set up as nonprofit mutual benefit corporations, as most are.',
        mechanism: {
          trigger: 'The meeting where directors are to be elected was not held within 60 days after its date, or, with no date set, within 15 months after the last one.',
          action: 'Hold the meeting.',
          deadline: 'If it does not, one member can ask the superior court to order it.',
          enforcement: 'Any member can apply to the superior court of the county, after giving the HOA notice. The court can set the time, place, record date and notice.',
          consequence: 'At a court ordered meeting, whoever attends or votes is a quorum, whatever the bylaws say (§7510(d)).',
        },
        asks: [
          { id: 'annual', label: 'Hold the meeting and elect directors', text: 'Call and hold the overdue meeting of the members to elect directors', cite: 'Corp. Code §7510(b)' },
          { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the meeting as the bylaws require' },
        ],
      },
      'North Carolina': {
        cite: 'G.S. 55A-7-03',
        scope: 'For HOAs set up as nonprofit corporations, as most are.',
        mechanism: {
          trigger: 'No annual meeting within 15 months after the last one, or the HOA did not hold a special meeting that members properly demanded.',
          action: 'Hold the meeting.',
          deadline: 'If it does not, the court sets the time and place.',
          enforcement: "Any member can apply to the superior court of the county of the HOA's principal office, after giving the HOA notice. The court can order the meeting and set its record date, notice and quorum.",
          consequence: 'The court may make the HOA pay all or part of your costs, including reasonable attorney fees.',
        },
        asks: [
          { id: 'annual', label: 'Hold the annual meeting', text: 'Call and hold the annual meeting of the members', cite: 'G.S. 55A-7-03' },
          { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the meeting as the bylaws require' },
        ],
      },
      Texas: {
        cite: 'Property Code §209.014',
        mechanism: {
          trigger: 'The board did not call an annual meeting. An owner demands one in writing, by certified mail, return receipt requested.',
          action: 'Call the annual meeting.',
          deadline: '30 days after the demand.',
          enforcement: 'Three or more owners can form an election committee and call a meeting to elect the board themselves. See Make your HOA hold an election.',
          consequence: 'Owners elect the board without waiting for it.',
        },
        asks: [
          { id: 'annual', label: 'Call the annual meeting', text: 'Call the annual meeting of the members within 30 days', cite: 'Property Code §209.014' },
          { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the meeting as the bylaws require' },
        ],
      },
    },
    general: {
      intro: "Most bylaws require an annual meeting, and many states' nonprofit corporation laws let a member ask a court to order one when it is skipped. Check your bylaws and your state's law. To call a special meeting, use Remove directors or call a vote.",
      asks: [
        { id: 'annual', label: 'Hold the annual meeting', text: 'Call and hold the annual meeting of the members that the bylaws require' },
        { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the meeting as the bylaws require' },
      ],
    },
  },

  'hold-election': {
    id: 'hold-election',
    flow: 'hold_election',
    title: 'Make your HOA hold an election',
    blurb: "Board seats not up for a vote? Some states let owners hold the election themselves, or have a court void one that broke the rules.",
    mode: 'letter',
    states: {
      // 董事在年会上选：开不成年会能请法院下令的州，选举同样走这一步（2026-12-23，10wneea 佐治亚七年没选举）。下面单独写了的州以单独写的为准。
      ...Object.fromEntries(Object.entries(NONPROFIT_MEETING).map(([state, m]) => [state, {
        ...m,
        mechanism: { ...m.mechanism, action: 'Hold the annual meeting and elect the directors.' },
        asks: [
          { id: 'annual', label: 'Hold the overdue election', text: 'Call and hold the overdue annual meeting of the members and elect the directors', cite: m.cite },
          { id: 'seats', label: 'Say which seats are open', text: 'Tell every owner which board seats are up and how to run for them' },
        ],
      }])),
      // NRS 82.306、82.291（2026-12-19 读过原文，leg.state.nv.us）
      Nevada: {
        cite: 'NRS 82.306',
        scope: 'For HOAs set up as nonprofit corporations. Community association law in NRS chapter 116 may also apply.',
        mechanism: {
          trigger: 'Directors were not elected within 18 months after the last election.',
          action: 'Hold the election.',
          deadline: 'If it does not, members can ask the district court to order it.',
          enforcement: 'One or more members holding 10 percent of the voting power can apply to the district court of the county of the principal office.',
          consequence: 'The court can order the election of directors.',
        },
        asks: [
          { id: 'annual', label: 'Hold the overdue election', text: 'Call and hold the overdue election of directors', cite: 'NRS 82.306' },
          { id: 'notice', label: 'Give notice', text: 'Send every owner notice of the election as the bylaws require' },
        ],
      },
      Texas: {
        cite: 'Property Code §209.014',
        mechanism: {
          trigger: "The board did not call the annual meeting. An owner demands it in writing, by certified mail, return receipt requested, to the HOA's registered agent and to the address on its latest management certificate.",
          action: 'Call the meeting.',
          deadline: '30 days after the demand.',
          enforcement: 'Three or more owners form an election committee. Each signs its notice before a notary, and it is filed with the county clerk.',
          consequence: "The committee can call a members' meeting only to elect the board, under the bylaws' notice, quorum and voting rules. It must hold the election within four months after filing, or it dissolves.",
        },
        tip: 'Our letter does not replace the certified mail demand. Send that yourself and keep the receipt.',
        asks: [
          { id: 'annual', label: 'Call the annual meeting', text: 'Call the annual meeting of the members to elect directors within 30 days', cite: 'Property Code §209.014' },
          { id: 'seats', label: 'Say which seats are open', text: 'Tell every owner which board seats are up and how to run for them' },
        ],
      },
      California: {
        cite: 'Civil Code §5145',
        mechanism: {
          trigger: 'The election broke the Davis-Stirling election rules or your own election rules.',
          action: 'Follow the election rules.',
          deadline: 'Sue within one year after the results are announced, or after the claim arises if that is later.',
          enforcement: 'File in superior court, or in small claims court if the amount fits.',
          consequence: "The court must void the results if you show the rules were not followed, unless the HOA proves it didn't change the outcome. It can add a penalty of up to $500 per violation, and an owner who wins gets reasonable attorney fees and costs.",
        },
        asks: [
          { id: 'rerun', label: 'Hold a new election', text: 'Set aside the election described below and hold a new one under the election rules', cite: 'Civil Code §5145' },
          { id: 'seats', label: 'Say which seats are open', text: 'Tell every owner which board seats are up and how to run for them' },
        ],
      },
    },
    general: {
      intro: 'Your bylaws set when directors are elected. If the board skips an election or breaks the rules, many states let owners ask a court to order or void one. Check your governing documents and state law.',
      asks: [
        { id: 'annual', label: 'Hold the election', text: 'Hold the election of directors that the bylaws require' },
        { id: 'seats', label: 'Say which seats are open', text: 'Tell every owner which board seats are up and how to run for them' },
      ],
    },
  },

  'reject-budget': {
    id: 'reject-budget',
    flow: 'reject_budget',
    title: "Reject your HOA's budget",
    blurb: 'In some states owners can vote down a budget the board adopted, and the old one stays in place.',
    mode: 'letter',
    states: {
      Washington: {
        cite: 'RCW 64.90.525',
        scope: "For communities under Washington's Uniform Common Interest Ownership Act.",
        mechanism: {
          trigger: 'The board adopts a proposed budget. Within 30 days it must send it to every owner and set a ratification meeting.',
          action: 'Hold the ratification meeting.',
          deadline: '14 to 50 days after the budget is sent.',
          enforcement: 'Owners with a majority of all votes in the association reject it at that meeting (or more, if the declaration says so), quorum or not.',
          consequence: 'The last ratified budget continues until owners ratify a new one.',
        },
        tip: 'A majority of all votes means owners who stay home count as not rejecting. Line up signatures before the meeting.',
        asks: [
          { id: 'send', label: 'Send the budget', text: 'Send every owner the proposed budget and the date of the ratification meeting', cite: 'RCW 64.90.525' },
          { id: 'explain', label: 'Explain the increases', text: "Explain in writing each change from last year's budget" },
        ],
      },
      Colorado: {
        cite: 'C.R.S. §38-33.3-303(4)',
        mechanism: {
          trigger: 'Within 90 days after adopting a proposed budget, the board must send every owner a summary and set a meeting.',
          action: 'Hold the meeting on the budget.',
          deadline: 'A reasonable time after the summary is sent, or as your bylaws say.',
          enforcement: 'A majority of all unit owners veto it at the meeting (or more, if the declaration says so), quorum or not.',
          consequence: 'The last budget that owners did not veto continues.',
        },
        tip: 'A majority of all owners means owners who stay home count as not vetoing. Line up signatures before the meeting.',
        asks: [
          { id: 'send', label: 'Send the budget', text: 'Send every owner the budget summary and the date of the meeting to consider it', cite: 'C.R.S. §38-33.3-303(4)' },
          { id: 'explain', label: 'Explain the increases', text: "Explain in writing each change from last year's budget" },
        ],
      },
      // 2026-12-13 罗德岛 1yejsic：预算要了几个月看不到。条文当天从州议会网站读过（§34-36.1-3.03(c)，§1.02 适用范围）。
      'Rhode Island': {
        cite: 'R.I. Gen. Laws §34-36.1-3.03(c)',
        scope: 'For condos created after July 1, 1982, or that opted into the Rhode Island Condominium Act.',
        mechanism: {
          trigger: 'The board adopts a proposed budget. Within 30 days it must send every owner a summary and set a ratification meeting.',
          action: 'Hold the ratification meeting.',
          deadline: '14 to 30 days after the summary is mailed.',
          enforcement: 'A majority of all unit owners reject it at that meeting (or more, if the declaration says so), quorum or not.',
          consequence: 'The last ratified budget continues until owners ratify a new one.',
        },
        tip: 'A majority of all owners means owners who stay home count as not rejecting. Line up signatures before the meeting.',
        asks: [
          { id: 'send', label: 'Send the budget', text: 'Send every owner the budget summary and the date of the ratification meeting', cite: 'R.I. Gen. Laws §34-36.1-3.03(c)' },
          { id: 'explain', label: 'Explain the increases', text: "Explain in writing each change from last year's budget" },
        ],
      },
      Utah: {
        cite: 'Utah Code §57-8a-215',
        scope: "For HOAs under Utah's Community Association Act.",
        mechanism: {
          trigger: "The board presents its adopted budget at a members' meeting.",
          action: 'Owners call a special meeting, as the declaration, articles or bylaws allow, to vote on it.',
          deadline: 'The vote must be within 45 days after the meeting where the budget was presented.',
          enforcement: 'Owners with at least 51% of all voting interests disapprove it.',
          consequence: 'The last budget the board adopted stays in effect until it adopts a new one.',
        },
        asks: [
          { id: 'meeting', label: 'Call the special meeting', text: 'Call a special meeting of the members, within 45 days after the budget was presented, to vote on disapproving it', cite: 'Utah Code §57-8a-215' },
          { id: 'explain', label: 'Explain the increases', text: "Explain in writing each change from last year's budget" },
        ],
      },
    },
    general: {
      intro: 'Some states and declarations let owners vote down a budget. Check your declaration and state law. You can still ask the board to explain it or rework it.',
      asks: [
        { id: 'explain', label: 'Explain the increases', text: "Explain in writing each change from last year's budget" },
        { id: 'rework', label: 'Rework the budget', text: 'Hold an open meeting with owners before adopting the budget, and rework it with their comments' },
      ],
    },
  },

  'hoa-audit': {
    id: 'hoa-audit',
    flow: 'hoa_audit',
    title: 'Make your HOA undergo an audit',
    blurb: 'Think money is being misused? In some states owners can ask a court to order an independent audit.',
    mode: 'letter',
    states: {
      Connecticut: {
        cite: 'Public Act 26-31',
        scope: 'In effect from October 1, 2026.',
        mechanism: {
          trigger: 'Owners with at least 20% of the votes certify in writing a good faith belief that an audit is needed, and get a signed opinion from an independent CPA who specializes in fraud or financial forensics that there appears to be evidence of fraud or misuse of funds.',
          action: "Retain an independent third party to audit the HOA's financial records.",
          deadline: 'Not available if an audit was completed in the past 12 months.',
          enforcement: 'Petition the Superior Court for the order.',
          consequence: 'The owners who petitioned pay for the audit. The HOA may charge a reasonable fee to produce the records.',
        },
        tip: 'Ask the board first. If it agrees, you skip the court.',
        asks: [
          { id: 'audit', label: 'Get an independent audit', text: "Retain an independent CPA to audit the association's financial records", cite: 'Public Act 26-31' },
          { id: 'share', label: 'Share the report', text: 'Give every owner a copy of the audit report' },
        ],
      },
    },
    general: {
      intro: 'Many declarations and bylaws let owners require an audit or a review, and some states require one. Check yours. Start with Get the HOA\'s rules, documents and financial records if you have not seen them.',
      asks: [
        { id: 'audit', label: 'Get an independent audit', text: "Retain an independent CPA to audit the association's financial records" },
        { id: 'share', label: 'Share the report', text: 'Give every owner a copy of the audit report' },
      ],
    },
  },

  'binding-order': {
    id: 'binding-order',
    flow: 'binding_order',
    title: 'Get a binding order against your HOA',
    blurb: 'In some states a state agency, not just a court, can order your HOA to follow the law.',
    mode: 'agency',
    states: {
      Arizona: {
        cite: 'A.R.S. §32-2199.01, §32-2199.02',
        mechanism: {
          trigger: "The HOA broke your community documents or Arizona's condominium or planned community laws.",
          action: 'File a petition with the Arizona Department of Real Estate, listing each issue.',
          deadline: 'The HOA has 20 days to respond. A justified petition goes to an administrative law judge.',
          enforcement: 'The judge can order the HOA to comply and impose a civil penalty for each violation. The order is binding and can be enforced through contempt of court.',
          consequence: 'If you win, the HOA repays your filing fee.',
        },
        tip: arizonaFeeNote(),
      },
      Nevada: {
        cite: 'NRS 116.760, NRS 116.785',
        mechanism: {
          trigger: 'Send the HOA a certified letter, return receipt requested, describing the violation and the fix you propose, and give it a reasonable chance to correct it.',
          action: "File an intervention affidavit (Form 530) with the Nevada Real Estate Division's Ombudsman.",
          deadline: 'Within one year after you discovered the violation, or should reasonably have discovered it.',
          enforcement: 'After notice and a hearing, the Commission for Common-Interest Communities can order the HOA to stop and to correct the violation, and can fine it.',
          consequence: 'A board member who knowingly and willfully broke the law can be removed from office.',
        },
      },
      // 2026-12-21 逐字读过原文后加上（见 state-offices.mjs）。这三个只管公寓。
      Florida: {
        cite: 'Fla. Stat. §718.501',
        scope: 'For condominiums only, not homeowners associations.',
        mechanism: {
          trigger: 'After the developer has turned over control, only these: the procedure and records on money matters (financial reports, budgets, reserves, common-expense assessments, fines, mixed funds), elections and recall, access to records, how meetings are held, conflicts of interest, removal of directors, reserve studies and milestone inspections. The list does not name late fees or a dispute over one owner\'s balance, and an ordinary repair dispute is not on it.',
          action: 'File a complaint with the Florida Division of Condominiums, Timeshares, and Mobile Homes.',
          deadline: 'The Division must acknowledge it within 30 days and act on it within 90 days, though it may go on after that.',
          enforcement: 'It can investigate and order the association to stop.',
          consequence: 'It can seek civil penalties of up to $5,000 for an offense.',
        },
      },
      Hawaii: {
        cite: 'HRS §514B-61, §514B-65, §514B-66',
        scope: 'For condominiums only, and only for some duties: registration, and the records the association must keep and give to owners.',
        mechanism: {
          trigger: 'The association did not register, or did not give you records the law says owners may have. Repairs and ordinary fines are not covered.',
          action: 'File a complaint with the Hawaii Real Estate Commission.',
          deadline: 'These sections set no deadline for you.',
          enforcement: 'It can investigate, examine the records, hold a hearing and order the association to stop the violation.',
          consequence: 'It can also ask a court for an injunction.',
        },
      },
      'Puerto Rico': {
        cite: 'Act 129-2020, Sections 65, 66 and 69',
        scope: 'For condominiums with at least one residential apartment.',
        mechanism: {
          trigger: 'An act or decision of the board, the council of owners or the managing agent that breaks the Act, the master deed or the bylaws, or seriously harms you.',
          action: 'File a complaint with the Department of Consumer Affairs (DACO). You must show you owe nothing to the council, unless the debt is what you dispute.',
          deadline: 'Thirty days to challenge a decision, counted from the day it was made if you were there or from its notice if not. Two years when it breaks the Act, the master deed or the bylaws.',
          enforcement: 'DACO decides the complaint and can impose civil fines.',
          consequence: 'The side that acted recklessly pays costs and attorney fees.',
        },
      },
    },
    general: {
      intro: 'We found no state agency here that can order an HOA to act; a court can. Use Injunctive relief to ask one.',
      asks: [],
    },
  },
};

export const POWER_IDS = Object.keys(POWERS);

/** 这个功能在这个州：有核对过条文的州给 rule，其它州给 general。 */
export function powerFor(id, state) {
  const p = POWERS[id];
  if (!p || !state) return null;
  const rule = p.states[state];
  if (rule) return { cited: true, state, cite: rule.cite, scope: rule.scope || '', mechanism: rule.mechanism, tip: rule.tip || '', asks: rule.asks || [] };
  // 有部门受理、但不能下命令的州：照实说它能做什么（2026-12-21）。
  const o = id === 'binding-order' ? /** @type {Record<string, any>} */ (OFFICES)[state] : null;
  const intro = o ? `No state agency here can order an HOA to act, but one can look at your complaint: the ${o.office} (${o.cite}). ${o.can} First: ${o.first}${o.deadline ? ` Deadline: ${o.deadline}` : ''}${o.cost ? ` Cost: ${o.cost}` : ''} A court can order the HOA; use Injunctive relief to ask one.` : p.general.intro;
  return { cited: false, state, cite: '', scope: '', mechanism: null, tip: '', intro, office: Boolean(o), asks: p.general.asks };
}

/** 有条文的州（浮层里提示「我们核对过这几个州」）。 */
export const citedStates = (id) => Object.keys(POWERS[id]?.states || {});

/** 写进信里的一行：有条文的带条文号。联名信每项不超过 300 字（special-meeting.mjs 的解析上限）。 */
export const askLine = (a) => (a.cite ? `${a.text} (${a.cite})` : a.text);

/**
 * 联名信（和 special-meeting-preview 的 letter 模板同一种格式，收信程序 parseSpecialMeetingBody 照常解析）。
 * extra（比如要撤销的那条规则）接在第一项后面，一行写完。
 * @param {{ community?: string, items?: string[], extra?: string, deliverBy?: string, name?: string, home?: string }} [p]
 */
export function powerLetterDraft({ community = '', items = [], extra = '', deliverBy = '', name = '', home = '' } = {}) {
  const clean = String(extra || '').replace(/\s+/g, ' ').trim();
  const lines = items.map((x, i) => (i === 0 && clean ? `${x}: ${clean}`.slice(0, 300) : x));
  return [
    'Hello FretGone,',
    '',
    `Community name: ${community}`.trimEnd(),
    'What we ask the board (one per line):',
    ...(lines.length ? lines.map(i => `- ${i}`) : ['- ']),
    '',
    `Deliver by (for example the date of the board vote, if any): ${deliverBy}`.trimEnd(),
    '',
    `Your name: ${name}`.trimEnd(),
    `Your home (address or unit): ${home}`.trimEnd(),
  ].join('\n');
}

export const powerLetterSubject = (state, ref) => `Joint letter to the board — ${state} HOA [FG-SM-${ref}]`;

// ---- Get a binding order：发 [FG-BO]，回一份申请材料包 ----

export const BINDING_TAG = /\[FG-BO-([a-z0-9]{6,12})\]/i;
export const bindingSubject = (state, ref) => `Binding order — ${state} [FG-BO-${ref}]`;

/**
 * 浮层发给 FretGone 的信（没填的行照样留标签，收信程序按标签读）。
 * @param {{ hoa?: string, issues?: string, fix?: string, discovered?: string, tried?: string, name?: string, home?: string }} [p]
 */
export function bindingDraft({ hoa = '', issues = '', fix = '', discovered = '', tried = '', name = '', home = '' } = {}) {
  const list = String(issues || '').split(/\n+/).map(s => s.replace(/^\s*[-*•\d.)]+\s*/, '').trim()).filter(Boolean);
  return [
    'Hello FretGone,',
    '',
    `HOA name: ${hoa}`.trimEnd(),
    'What the HOA did wrong (one issue per line):',
    ...(list.length ? list.map(x => `- ${x}`) : ['- ']),
    '',
    `What the HOA should do to fix it: ${fix}`.trimEnd(),
    `When I found out: ${discovered}`.trimEnd(),
    `What I already tried: ${tried}`.trimEnd(),
    '',
    `Your name: ${name}`.trimEnd(),
    `Your home (address or unit): ${home}`.trimEnd(),
  ].join('\n');
}
