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
//   binding-order  亚利桑那 A.R.S. §32-2199.01 / .02（ADRE 页面：每项 $500，最多 4 项）；内华达 NRS 116.760 / 116.785
// ChatGPT 说内华达罚款最高 $5,000，条文写的是每项不超过 $1,000——所以浮层不写金额，只说「可以罚款」。
// 其它州不编条文号：general 说大意，并说清要核对章程和州法。
//
// 前五个走现成的联名信流程 [FG-SM]（邻居用邮件签名、我们投递、14 天没书面答复发跟进信），
// 主题、正文格式和 financial-obligations 一样，special-meeting.mjs 照常解析。
// binding-order 发 [FG-BO]，binding-order.mjs 回一份申请材料包。FretGone 不能下命令，只帮业主去申请。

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

const courtLine = 'You can ask a court to order it. See Injunctive relief.';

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
      intro: "Most bylaws require an annual meeting, and many states' nonprofit corporation laws let a member ask a court to order one when it is skipped. Check your bylaws and your state's law. To call a special meeting, use Get neighbors to sign.",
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
      intro: 'Many declarations and bylaws let owners require an audit or a review, and some states require one. Check yours. Start with HOA financial records if you have not seen them.',
      asks: [
        { id: 'audit', label: 'Get an independent audit', text: "Retain an independent CPA to audit the association's financial records" },
        { id: 'share', label: 'Share the report', text: 'Give every owner a copy of the audit report' },
      ],
    },
  },

  // 2026-12-12 晚 佛州 1yhxt4w：前董事说现任董事会违反章程和州法、闭门开会，想「把董事会拿下」，约 400 户里只有少数人知情。
  // 最硬的手段是罢免董事。条文当天从官方页面读过：Fla. Stat. §720.303(10)、A.R.S. §33-1813、NRS 116.31036、
  // Cal. Corp. Code §7222、§7510(e)、§7511(c) 和 Civ. Code §5100。签名要按各州的方式送达，邮件收签名不算，
  // 所以这个功能不走联名信流程：网页上直接生成给邻居的邀请和一张打印签字表。
  'remove-board': {
    id: 'remove-board',
    flow: 'remove_board',
    title: 'Remove your HOA board members',
    blurb: 'Board ignoring the rules? Owners can vote directors out. In some states a petition forces the vote.',
    mode: 'petition',
    states: {
      Florida: {
        cite: 'Fla. Stat. §720.303(10)',
        scope: 'For HOAs; condos follow different rules.',
        mechanism: {
          trigger: 'A majority of all voting interests sign a written recall agreement or ballot. No meeting is needed.',
          action: 'The board holds a board meeting and certifies the recall, or takes it to arbitration or court.',
          deadline: 'Within 5 full business days after the signed recall is served by certified mail or in person.',
          enforcement: 'A board that will not certify must itself file in court or for state arbitration within 5 full business days.',
          consequence: 'Once certified, those directors are out immediately and must hand over records within 5 business days.',
        },
        tip: "Use the state's recall form, not a plain signature sheet. A signature counts for 120 days. If you recall most of the board, the form must list replacement candidates.",
      },
      Arizona: {
        cite: 'A.R.S. §33-1813',
        scope: 'For planned communities.',
        mechanism: {
          trigger: 'A petition signed by 25% of the votes or 100 votes, whichever is less. Over 1,000 members: 10% or 1,000 votes, whichever is less.',
          action: 'Call and hold a special meeting. A majority of those voting removes the director.',
          deadline: 'Within 30 days after the board receives the petition.',
          enforcement: 'If the board does not call and hold it in time, the board members are deemed removed at midnight on day 31.',
          consequence: 'Directors can be removed with or without cause.',
        },
        tip: 'You get one petition per director per term. Developer-appointed directors cannot be removed this way.',
      },
      Nevada: {
        cite: 'NRS 116.31036',
        mechanism: {
          trigger: 'A petition signed by 10% of voting members (or less if the bylaws say so), mailed return receipt requested or served on the board or community manager.',
          action: 'Hold a removal election by secret ballot.',
          deadline: 'Ballots go out 15 to 60 days after the petition arrives, and are counted within 90 days.',
          enforcement: 'The HOA may not make rules that unreasonably get in the way of collecting signatures. If it will not hold the vote, see Get a binding order.',
          consequence: 'Removal needs yes votes from at least 35% of all voting members and a majority of the votes cast.',
        },
        tip: 'Developer-appointed directors cannot be removed this way.',
      },
      California: {
        cite: 'Corp. Code §7222, §7510(e), §7511(c)',
        mechanism: {
          trigger: 'Owners with 5% of the voting power sign a written request for a special meeting to remove directors, handed to the president, vice president, secretary or board chair.',
          action: 'Give notice of the meeting and vote by secret ballot (Civil Code §5100).',
          deadline: 'Notice within 20 days. The meeting is 35 to 150 days after the request.',
          enforcement: 'If notice is not given in 20 days, the owners who signed may give it, or the superior court orders it.',
          consequence: 'Under 50 members, removal needs a majority of all members; with 50 or more, a member vote with a quorum.',
        },
        tip: 'If your HOA uses cumulative voting, removing a single director is harder.',
      },
    },
    general: {
      intro: "Most bylaws, and many states' nonprofit corporation laws, let members remove directors by a vote at a meeting. Check your bylaws for the number of signatures that calls a meeting.",
      asks: [],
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
          consequence: 'If you win, the HOA repays your filing fee. The Department lists the fee as $500 per issue, up to four issues.',
        },
      },
      Nevada: {
        cite: 'NRS 116.760, NRS 116.785',
        mechanism: {
          trigger: 'Send the HOA a certified letter, return receipt requested, describing the violation and the fix you propose, and give it a reasonable chance to correct it.',
          action: "File an intervention affidavit (Form 530) with the Nevada Real Estate Division's Ombudsman.",
          deadline: 'Within one year after you discovered the violation.',
          enforcement: 'After notice and a hearing, the Commission for Common-Interest Communities can order the HOA to stop and to correct the violation, and can fine it.',
          consequence: 'A board member who knowingly and willfully broke the law can be removed from office.',
        },
      },
    },
    general: {
      intro: 'In most states no agency can order an HOA; a court can. Use Injunctive relief to ask one.',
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
  return { cited: false, state, cite: '', scope: '', mechanism: null, tip: '', intro: p.general.intro, asks: p.general.asks };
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

// ---- Remove your HOA board members：给邻居的邀请 + 打印签字表（不走邮件收签名） ----

export const RECALL_GUIDE_FL = 'https://www2.myfloridalicense.com/lsc/documents/CorrectedRecallGuideHOA.pdf';

const oneLine = (s) => String(s || '').replace(/\s+/g, ' ').trim();

/** 给邻居的邀请（业主自己从自己邮箱发）。 */
export function removalInvite({ state = '', community = '', directors = '', reason = '', name = '', home = '' } = {}) {
  const who = oneLine(directors);
  return [
    'Hi neighbor,',
    '',
    `I want owners to vote on removing ${who ? who : 'one or more directors'} from the board of ${oneLine(community) || 'our association'}.`,
    ...(oneLine(reason) ? ['', `Why: ${oneLine(reason)}`] : []),
    '',
    state === 'Florida'
      ? `In Florida this takes a written recall signed by a majority of all voting interests, on the state's form: ${RECALL_GUIDE_FL}`
      : 'It starts with a signed petition. One signature per home, on paper.',
    '',
    'Can you sign? Reply and I will bring it to you.',
    ...(oneLine(name) ? ['', `${oneLine(name)}${oneLine(home) ? `, ${oneLine(home)}` : ''}`] : []),
  ].join('\n');
}

const PETITION_ASK = {
  Arizona: 'Under A.R.S. §33-1813, we petition for the removal of the director(s) named above and ask the board to call, notice and hold a special meeting within thirty days after receiving this petition.',
  Nevada: 'Under NRS 116.31036, we petition for a removal election of the director(s) named above.',
  California: 'Under Corporations Code §7510(e), we request a special meeting of the members for the purpose of removing the director(s) named above under Corporations Code §7222, with a vote by secret ballot (Civil Code §5100). Please give notice within 20 days (§7511(c)).',
};

/** 打印签字表。佛州要用州里的表，所以返回空。 */
export function removalPetition({ state = '', community = '', directors = '', lines = 25 } = {}) {
  if (!state || state === 'Florida') return '';
  const c = oneLine(community) || '______________________';
  return [
    `PETITION TO REMOVE DIRECTOR(S) — ${c}`,
    '',
    `To the Board of Directors of ${c}`,
    '',
    `Director(s) to be removed: ${oneLine(directors) || '______________________'}`,
    '',
    PETITION_ASK[state] || 'Under our bylaws, we request a special meeting of the members to vote on removing the director(s) named above.',
    '',
    'Each signer is an owner entitled to vote. One signature per home.',
    '',
    'No.   Printed name                 Home address or unit         Signature                    Date',
    ...Array.from({ length: lines }, (_, i) => `${String(i + 1).padStart(2)}    ______________________       ______________________       ______________________       ________`),
  ].join('\n');
}
