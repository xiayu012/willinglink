// 董事会不开会、每位董事签书面同意就作数：各州规则（2026-12-23，起因：肯塔基一位会长要批报销和律师的事，其他三位董事都不回邮件，r/HOA 1i33oe4）。
// 56 个辖区逐条读过；出处网址和没查到的在 law-sweeps.mjs 的“董事不开会、签书面同意”那条记录里，两边由 board-consent.test.mjs 对齐。
// 关键发现：非营利公司法大多说“全体董事签字就行”，但社区法常常更严（董事会会议必须对业主公开），社区法优先。所以按州分成几种做法：
//   all      每位董事都签同意才成立（肯塔基 KRS 273.375 等多数州）
//   majority 过半数签了就成立（内华达）
//   notice   给每位董事书面通知，到点时赞成票够数、没人要求开会就成立；没回的算弃权（科罗拉多、犹他：法律要求通知里写明这一点）
//   chance   人人有机会说话和投票，过半数即可（德州 HOA）
//   respond  每个人都要回，过半数赞成即可（田纳西）
//   thirds   全体董事的三分之二（康涅狄格），要写明谁同意谁不同意
//   meeting  法律要求在会上投票，签字不算数：直接排进会议
//   bylaws   没读到这条法律：只有协会自己的文件允许才能签
// only / not：法律写明只能签、或不能签的事项种类。
// open：法律要求董事会会议对业主公开，但没说签字能不能代替。我们保守：关系到业主钱包和权利的几种（OWNERS）仍上会，日常的可以签，下次会上念出来。
// tell：法律要求签完尽快告诉全体业主。days：上会要提前几天通知（读到的原文；没写的用 4 天，同 board-meeting/rules.ts）。
// 佐治亚、北达科他、明尼苏达、威斯康星、弗吉尼亚的章程可以放宽到不必全体：我们看不到章程，一律按全体签。
export const KINDS = {
  pay: 'Pay a bill or reimburse someone',
  contract: 'Hire someone or sign a contract',
  repair: 'Repair or replace something',
  lawyer: 'Give the lawyer an instruction',
  done: 'Carry out something a board meeting already approved',
  improve: 'Add or build something new',
  budget: 'Adopt or change the budget',
  assessment: 'Raise dues or charge a special assessment',
  fine: 'Fine an owner or take action against one',
  rule: 'Adopt or change a rule',
  loan: 'Borrow or lend money',
  property: 'Buy or sell property',
  seat: 'Fill a board seat or choose an officer',
  other: 'Something else',
};
export const OWNERS = ['budget', 'assessment', 'fine', 'rule', 'loan', 'property'];
const LAWFUL_DAYS = 4;

const all = (law, x = {}) => ({ mode: 'all', law, ...x });
const meeting = (law, x = {}) => ({ mode: 'meeting', law, ...x });
const bylaws = (x = {}) => ({ mode: 'bylaws', law: '', ...x });
const both = (r) => ({ hoa: r, condo: r });
const open = { open: true };
const minor = (law, x = {}) => all(law, { only: ['done'], tell: true, ...x });

/** @type {Record<string, { hoa: any, condo: any }>} */
export const CONSENT = {
  Alabama: both(all('Ala. Code 10A-3-2.14')),
  Alaska: both(all('AS 10.20.695')),
  Arizona: both(meeting('A.R.S. 33-1804 and 33-1248')),
  Arkansas: both(all('Ark. Code 4-33-821')),
  California: both(meeting('Civil Code 4910')),
  Colorado: both({ mode: 'notice', law: 'C.R.S. 7-128-202', ...open }),
  Connecticut: both({ mode: 'thirds', law: 'C.G.S. 47-250', tell: true, days: 5 }),
  Delaware: both(all('25 Del. C. 81-308A', { not: [...OWNERS, 'contract', 'repair', 'improve'], tell: true, days: 10 })),
  'District of Columbia': both(all('D.C. Code 29-406.21')),
  Florida: { hoa: meeting('Fla. Stat. 720.303(2)'), condo: meeting('Fla. Stat. 718.112(2)(c)') },
  Georgia: both(all('O.C.G.A. 14-3-821')),
  Hawaii: both(all('HRS 414D-144', open)),
  Idaho: both(all('Idaho Code 30-30-613')),
  Illinois: { hoa: meeting('765 ILCS 160/1-40'), condo: meeting('765 ILCS 605/18(a)(9)') },
  Indiana: both(all('Ind. Code 23-17-15-2')),
  Iowa: both(all('Iowa Code 504.822')),
  Kansas: both(minor('K.S.A. 58-4612', { days: 5 })),
  // 起因州。独栋小区法 381.793(2) 说会议对业主公开，但章程可以另定。
  Kentucky: { hoa: all('KRS 273.375', open), condo: all('KRS 273.375') },
  Louisiana: { hoa: minor('La. R.S. 9:1141.26', { days: 30 }), condo: all('La. R.S. 12:224(E)(9)') },
  Maine: both(all('13-B M.R.S. 707')),
  Maryland: both(all('Md. Code, Corps. and Ass’ns 2-408(c)', open)),
  Massachusetts: both(bylaws()),
  Michigan: both(all('MCL 450.2525')),
  Minnesota: both(all('Minn. Stat. 317A.239', open)),
  Mississippi: both(all('Miss. Code 79-11-257')),
  Missouri: both(all('RSMo 355.381')),
  Montana: both(all('MCA 35-2-428')),
  Nebraska: both(all('Neb. Rev. Stat. 21-1981')),
  Nevada: both({ mode: 'majority', law: 'NRS 82.271', days: 10, ...open }),
  'New Hampshire': { hoa: bylaws(), condo: meeting('RSA 356-B:37-c', { days: 10 }) },
  'New Jersey': { hoa: meeting('N.J.S.A. 45:22A-46'), condo: meeting('N.J.S.A. 46:8B-13') },
  'New Mexico': both(all('NMSA 53-8-97', open)),
  'New York': both(all('N.Y. Not-for-Profit Corporation Law 708(b)')),
  'North Carolina': both(all('N.C.G.S. 55A-8-21')),
  'North Dakota': both(all('N.D.C.C. 10-33-43')),
  Ohio: { hoa: all('R.C. 5312.04(E)'), condo: all('R.C. 5311.08(A)(4)(b)') },
  Oklahoma: both(all('18 O.S. 1027(F)')),
  Oregon: { hoa: meeting('ORS 94.644'), condo: meeting('ORS 100.420') },
  Pennsylvania: both(all('15 Pa.C.S. 5727(b)')),
  'Rhode Island': both(all('R.I. Gen. Laws 7-6-104')),
  'South Carolina': both(all('S.C. Code 33-31-821')),
  'South Dakota': both(all('SDCL 47-23-6')),
  Tennessee: both({ mode: 'respond', law: 'Tenn. Code 48-58-202' }),
  Texas: {
    hoa: { mode: 'chance', law: 'Tex. Prop. Code 209.0051(h)', not: [...OWNERS, 'improve', 'seat'] },
    condo: all('Tex. Prop. Code 82.108(c)(2)', { not: ['fine'] }),
  },
  Utah: both({ mode: 'notice', law: 'Utah Code 16-6a-813(2)', ...open }),
  Vermont: both(minor('27A V.S.A. 3-108(b)(9)', { days: 10 })),
  Virginia: { hoa: meeting('Va. Code 55.1-1816'), condo: meeting('Va. Code 55.1-1949') },
  // 旧的 64.34、64.38 正在废止，64.90.445 逐步管到所有社区，统一按它。要业主认可的预算也可以签。
  Washington: both(minor('RCW 64.90.445(2)(i)', { only: ['done', 'budget'], days: 14 })),
  'West Virginia': both(all('W. Va. Code 31E-8-821')),
  Wisconsin: both(all('Wis. Stat. 181.0821')),
  Wyoming: both(all('Wyo. Stat. 17-19-821')),
  'Puerto Rico': { hoa: all('General Corporations Act, Article 4.01(E)'), condo: bylaws() },
  // 属地：关岛、维尔京、北马里亚纳只读到商业公司法的同类条文，没读到它管不管业主协会；萨摩亚没有这条。都按协会自己的文件。
  Guam: both(bylaws()),
  'U.S. Virgin Islands': both(bylaws()),
  'Northern Mariana Islands': both(bylaws()),
  'American Samoa': both(bylaws()),
};

export function consentRule(state, kind, allowed = false) {
  const r = CONSENT[state]?.[kind === 'condo' ? 'condo' : 'hoa'] || bylaws();
  return { days: LAWFUL_DAYS, open: false, tell: false, ...r, ...(r.mode === 'bylaws' ? { mode: allowed ? 'all' : 'meeting' } : {}) };
}

/** 这一项能不能签字决定。返回空串 = 能；否则是给董事看的理由。 */
export function mustMeet(rule, itemKind) {
  if (rule.mode === 'meeting') return rule.law ? `${rule.law} calls for the board to vote at a meeting.` : 'We found no law here that lets a board decide by signature, so it needs a meeting unless your bylaws allow it.';
  if (rule.only && !rule.only.includes(itemKind)) return `${rule.law} lets directors sign only to carry out what a meeting already approved.`;
  if (rule.not?.includes(itemKind)) return `${rule.law} does not let the board decide this kind of item outside a meeting.`;
  if (rule.open && OWNERS.includes(itemKind)) return 'Board meetings here are open to owners, and this one affects them, so it belongs at a meeting.';
  return '';
}

/** 上会要提前几天通知。预算、摊派、规则一律至少 14 天：佛州两部法都这么写，别州多半更短。 */
export const noticeDays = (rule, kinds) => Math.max(rule.days, kinds.some((k) => ['budget', 'assessment', 'rule'].includes(k)) ? 14 : 0);

export const majority = (n) => Math.floor(n / 2) + 1;
export function needText(rule, n) {
  if (rule.mode === 'majority') return `${majority(n)} of ${n} directors must sign.`;
  if (rule.mode === 'thirds') return `${Math.ceil((n * 2) / 3)} of ${n} directors must sign.`;
  if (rule.mode === 'notice') return `It passes at the deadline if ${majority(n)} of ${n} directors agree and nobody asks for a meeting.`;
  if (rule.mode === 'chance') return `Every director gets time to answer. ${majority(n)} of ${n} must agree.`;
  if (rule.mode === 'respond') return `All ${n} directors must answer, and ${majority(n)} must agree.`;
  return n === 1 ? 'You must sign.' : `All ${n} directors must sign.`;
}

/** 一项现在的结果：answers = 'yes' | 'no' | 'meet' 的数组，n = 董事总数，late = 截止时间已过。'open' 继续等，'signed' 成立，'meeting' 上会。沉默永远不算同意。 */
export function decide(rule, answers, n, late) {
  const yes = answers.filter((a) => a === 'yes').length;
  const against = answers.length - yes;
  const everyone = answers.length >= n;
  const asked = answers.includes('meet');
  if (rule.mode === 'majority' || rule.mode === 'thirds') {
    const need = rule.mode === 'thirds' ? Math.ceil((n * 2) / 3) : majority(n);
    return yes >= need ? 'signed' : late || n - against < need ? 'meeting' : 'open';
  }
  if (rule.mode === 'notice' || rule.mode === 'chance' || rule.mode === 'respond') {
    if (asked && rule.mode !== 'chance') return 'meeting';
    if (everyone || (late && rule.mode !== 'respond')) return yes >= majority(n) ? 'signed' : 'meeting';
    return late ? 'meeting' : 'open';
  }
  if (rule.mode !== 'all') return 'meeting';
  return yes >= n ? 'signed' : against > 0 || late ? 'meeting' : 'open';
}

/** 发起页上给人看的几步，网站 AI 读的也是这一份（defs/decide-without-meeting.ts）。照实写页面上能做什么；改了动作（actions.ts 的 act）或时限，这里一起改。
 *  各州要几个人签不写死：董事自己的页面上按他那一州写着。 */
export const CONSENT_STEPS = [
  { title: 'Check it, then sign and send it', text: 'We email you one link. No other director hears from us until you sign and send. The items and the meeting time stay as you entered them, and we set the deadline to sign. To change an item or the meeting time, stop it on your page and start again. If a director’s email is wrong, you can replace it on your page while signing is open, as long as that director has not signed.' },
  { title: 'Each director signs', text: 'The deadline is at most seven days away. Until then, or until an item is decided, each director answers it on their own page and can change that answer. How many must agree depends on your state, and the page says it. We remind the ones who have not answered. Silence and email replies never count as yes.' },
  { title: 'The rest goes to a meeting', text: 'Items that are not settled by signature, or that your state wants decided at a meeting, go to the online meeting at the time you picked. Every director gets the notice, the agenda and the link, and you get a notice to post for owners. Directors vote on their own pages from ten minutes before the meeting until three hours after it starts. More than half of all directors must say yes.' },
  { title: 'Keep the record', text: 'Every director can print the signed consent and the minutes with each vote. The director who started it can withdraw it until voting opens. What was already signed stays decided.' },
];
/** 这位董事现在在自己页面上能做什么，写进给他的短信里。 @param {string} stage @param {boolean} starter */
export const directorCan = (stage, starter) => ({
  draft: starter ? 'No other director has been contacted yet. On your page you can sign and send the items, correct a director’s email, or stop it. To change an item or the meeting time, stop it and start again.' : '',
  signing: `On your page you can sign or change your answer until the deadline.${starter ? ' You can also correct the email of a director who has not signed, or withdraw the items.' : ''}`,
  meeting: `On your page you can join the meeting and vote. Voting opens ten minutes before it starts.${starter ? ' Until then you can also call it off.' : ''}`,
  done: 'This is decided. On your page you can print the record for the minutes.',
}[stage] ?? '');
