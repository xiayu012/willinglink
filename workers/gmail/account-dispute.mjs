// 纠正 HOA 账户（2026-12-10，从 Reddit 案例提炼）：
//   TN：特别摊派的付款被记进了普通月费，再被收 $50 滞纳金、威胁留置权；
//   IL：车碰了车库门禁，物业说董事会要表决向业主收 ~$7k，没给发票和证据；
//   TX：年费 ~$300 却欠到 ~$7k 催收，想谈减免和分期。
// 都是"账户上有一笔不该这样记的钱"：要明细账、要按法律顺序入账、退滞纳金、赔偿扣款先给证据和申辩、
// 要分期。业主从首页发来带 [FG-AC-xxxx] 的邮件 → 回一封写好的信（业主自己从自己邮箱发给董事会/物业）
// → SENT [日期] → 30 天没回音发跟进信 → DONE 结案。全部确定性模板，不调模型、不替业主给 HOA 发信。
import { NOTICE, SALE } from './situations.mjs';
import { fineDebt, fineDebtAsks, fineDebtCollector, lienTalk } from './fine-debt.mjs';
import { oldDuesAsks } from './old-dues.mjs';
import { clearedLetter } from './account-cleared.mjs';
import { whereElse } from './state-offices.mjs';
import { addDays, fineToday, parseDate, stripForward, protestLines, CA_NEXT } from './fine-dispute.mjs';
import { MEETING_STATES } from './special-meeting-states.mjs';
import { claimsExempt, exemptionAsk } from './small-community-exemption.mjs';
import { human } from './dates.mjs';
import { BLAMED_DAYS, blamedAsks, damageChargeLaw } from './damage-charge.mjs';
import { LATE_FEE_SPLIT, lateFeeAsk, lateFeeRule } from './late-fee-limits.mjs';

export const ACCOUNT_STATES = MEETING_STATES;

// 只写 2026-12-10 核对过的条文；没有核对的州不写州法句子，信照样能用（要明细、要证据、要申辩是通用要求）。
// order = 法律规定的付款入账顺序；plan = 分期还款；chargeback = 赔偿扣款前的程序。
const LAW = {
  California: {
    order: 'Under Civil Code §5655(a), a payment must be applied to assessments owed first, and only then to collection costs, attorney fees, late charges or interest.',
    plan: 'Under Civil Code §5665, I may ask to meet with the board to discuss a payment plan, and I ask for that meeting.',
    chargeback: 'Under Civil Code §5855, before the board imposes a charge to reimburse the association for repairing damage to the common area, I must get written notice at least 10 days before the meeting and a chance to be heard, and the board must tell me its decision in writing within 14 days. Under §5855(g), the charge is not effective against me unless the board has done all of this. If we still disagree after the meeting, I may request internal dispute resolution under §5910. Under §5725(a), a charge like this can become a lien only if the governing documents authorize it.',
  },
  Texas: {
    order: 'Under Texas Property Code §209.0063, a payment must be applied first to delinquent assessments, then current assessments, and only later to attorney fees, fines and other amounts. A fine may not be given priority over any other amount owed.',
    plan: 'Under Texas Property Code §209.0062, the association must offer a payment plan of at least three months, and I ask for one.',
    collection: 'Under Texas Property Code §209.0064, the association may not refer my account to a collection agent or attorney without first sending written notice by certified mail that gives me at least 45 days to cure or to enter a payment plan.',
  },
  Colorado: {
    plan: 'Under C.R.S. §38-33.3-316.3, before referring my account to collection, the association must offer me a payment plan of at least 18 months, and I ask for one.',
  },
  Florida: {
    order: 'Under Fla. Stat. §720.3085(3)(b), a payment is applied first to interest, then late fees, then costs and attorney fees, then the assessment. Please show that order in the statement.',
    collection: 'Under Fla. Stat. §720.3085, the association may not charge me attorney fees on a past-due assessment without first sending a written notice of late assessment that gives me 30 days to pay.',
  },
};
const FLORIDA_CONDO = { order: 'Under Fla. Stat. §718.116(3), a payment is applied first to interest, then late fees, then costs and attorney fees, then the assessment. Please show that order in the statement.' };
// 亚利桑那公寓（条文 2026-12-21 读过原文）：业主没另行指定时，付款先抵会费。
const ARIZONA_CONDO = { order: 'Unless I direct otherwise, Ariz. Rev. Stat. §33-1256(K) applies my payments to unpaid assessments first, then late charges on them, collection costs and court-awarded attorney fees, and only then to other fees, fines or interest. Please show that order in the statement.' };

export function accountLaw(state, kind = 'hoa') {
  if (!ACCOUNT_STATES.includes(state)) return null;
  if (state === 'Florida' && kind === 'condo') return FLORIDA_CONDO;
  if (state === 'Arizona' && kind === 'condo') return ARIZONA_CONDO;
  if (state === 'New Jersey' && kind === 'condo') return { ...LAW[state], order: 'Under N.J.S.A. § 46:8B-14(k), the association must provide a fair and efficient procedure, readily available as an alternative to litigation, for resolving housing-related disputes with unit owners. I ask to use it for this dispute: please tell me how to start it.' };
  return LAW[state] || {};
}

// 首页浮层上给业主看的要点（第二人称、短）；信里用的是上面第一人称的整句。
const FACTS = {
  California: [
    'Payments go to assessments first, before fees, late charges or interest (Civ. Code §5655).',
    'If you cannot agree on a charge, you can pay it and everything else levied under protest and ask small claims court to decide, if the disputed amount is within the court\'s limit (§5658(a)).',
    'You can ask to meet the board about a payment plan (§5665).',
    'A repair charge needs 10 days\' notice and a hearing first (§5855).',
  ],
  Texas: [
    'Payments go to assessments first; fines come last (Prop. Code §209.0063).',
    'The HOA must offer a payment plan of at least 3 months (§209.0062).',
    'No collection agency or lawyer without 45 days\' notice by certified mail (§209.0064).',
  ],
  Colorado: ['Before collections, the HOA must offer a payment plan of at least 18 months (C.R.S. §38-33.3-316.3).'],
  Florida: [
    'Payments go to interest, late fees and costs before the assessment (Fla. Stat. §720.3085(3)(b)). Ask for a statement that shows it.',
    'No attorney fees on a late assessment without a written notice first that gives you 30 days to pay (§720.3085).',
  ],
};
const FACTS_FL_CONDO = ['Payments go to interest, late fees and costs before the assessment (Fla. Stat. §718.116(3)). Ask for a statement that shows it.'];

/** 首页上显示的州法要点（没有就返回空数组）。 */
export function accountLawLines(state, kind = 'hoa') {
  const facts = state === 'Florida' && kind === 'condo' ? FACTS_FL_CONDO : FACTS[state] || [];
  const late = lateFeeRule(state, kind);
  return late ? [...facts, late.fact] : facts;
}

/** 公寓和独栋小区引的法条不同的州：页面要问是不是公寓（以前只问佛州，亚利桑那和新泽西的公寓条文永远用不上）。 */
export const KIND_STATES = [...new Set(['Florida', 'Arizona', 'New Jersey', ...LATE_FEE_SPLIT])];

const LATE = /\blate[- ](fees?|charges?|penalt(y|ies))\b|\binterest\b/i;
/** 这封信要不要写滞纳金上限：勾了滞纳金，或经过里提到。自己不认属于协会、或只是要回自己的钱时不写。 */
function lateAsk(p, problems) {
  if (problems.includes('notmember') || problems.every((x) => x === 'owed')) return '';
  return problems.includes('fees') || LATE.test(p.details || '') ? lateFeeAsk(p.state, p.kind, p.today) : '';
}

const THIRD = /\b(he|she|him|his|her|hers|they|them|their|theirs)\b/i;
const VERBS = { has: 'have', is: 'am', does: 'do', says: 'say', disputes: 'dispute', believes: 'believe', wants: 'want', asks: 'ask', pays: 'pay', owes: 'owe', needs: 'need' };
const PAST = 'was|had|did|paid|sent|got|received|made|mailed|asked|called|wrote|emailed|bought|moved|never|always|already|disputed|missed|set';
/**
 * 经过段落（2026-12-23）：信以本人名义写，AI 归纳的经过却常写成“The homeowner was charged… April..”。
 * 双句号并成一个，句尾补上。整段没有“我”、又分明在说寄信人自己时，才改成第一人称；
 * 提到前任业主、别的业主，或有拿不准指谁的代词、认不出的句式，就一字不动，宁可绕口也不改错人。
 */
export function tidyDetails(text, name = '') {
  let t = String(text || '').replace(/\s+/g, ' ').trim().replace(/(?<!\.)\.\s?\.(?!\s?\.)/g, '.');
  if (/[\p{L}\p{N})%"'”’]$/u.test(t)) t += '.';
  if (/\b(I|me|my|mine|we|us|our)\b/.test(t) || /\b(previous|former|prior|past|new|next|other|another|each|every|all|first|second|co)[- ]?(home|unit|property)?[- ]?owner/i.test(t)) return t;
  const full = String(name || '').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const who = `\\b(?:the (?:homeowner|unit owner|property owner|owner|sender|user)${full.includes(' ') ? `|${full}` : ''})(?![-\\w])`;
  const out = t
    .replace(/\btheir (own )?(account|payments?|dues|home|house|unit|lot|checks?|bank|autopay|balance|mortgage)\b/gi, (_m, own, x) => `my ${own || ''}${x}`)
    .replace(new RegExp(`${who}['’]s\\b`, 'gi'), 'my')
    .replace(new RegExp(`\\b(to|from|for|by|charged|told|billed|sent|gave|fined|against|asked|notified) ${who}(?= *(?:$|[.,;]|\\$?\\d|(?:a|an|to|in|on|for|that|the)\\b))`, 'gi'), '$1 me')
    .replace(new RegExp(`${who} (${Object.keys(VERBS).join('|')}|${PAST})\\b`, 'gi'), (_m, verb) => `I ${VERBS[verb.toLowerCase()] || verb}`)
    .replace(/(^|[.!?] )my\b/g, '$1My');
  // 没改干净（还剩“the owner”或他、她、他们）就整段退回原样；一处“我”都没改出来的也不动。
  return THIRD.test(out) || new RegExp(who, 'i').test(out) || !/\b(I|me|my)\b/i.test(out) ? t : out;
}

// 2026-12-21 起诉或止赎时，信里加一句“该州法律在协会止赎前要求的前提条件”（条文原句来自本地法条库，见 law-sweeps.mjs“协会为欠费止赎前必须满足的条件”，56 个辖区查过）。
// 只写读到原句的州；写成“如果协会要止赎，请书面确认……”，不说协会违法。没有前提条件的州什么都不加。
const FORECLOSE = {
  Arizona: { hoa: 'Ariz. Rev. Stat. §33-1807(A) allows foreclosure of the association\'s lien only if the owner has been and remains delinquent for a period of eighteen months or in the amount of $10,000 or more, whichever occurs first, and the board must first make reasonable efforts to offer a payment plan.', condo: 'Ariz. Rev. Stat. §33-1256(A) allows foreclosure of the association\'s lien only if the unit owner has been and remains delinquent for a period of one year or in the amount of $1,200 or more, whichever occurs first, and the board must first make reasonable efforts to offer a payment plan.' },
  California: 'Cal. Civ. Code §5720(b) bars foreclosure, judicial or nonjudicial, to collect delinquent assessments of less than $1,800, not counting late charges, fees, collection costs, attorney\'s fees or interest, unless the assessments are more than 12 months delinquent (§5720(c)(1)).',
  // 科罗拉多 2026-12-23 读原文补：“any legal action filed without evidence of the recorded vote authorizing the action must be dismissed”。
  Colorado: 'C.R.S. §38-33.3-316(11) allows foreclosure of the association\'s lien only if the balance equals or exceeds six months of common expense assessments and the board has resolved, by a recorded vote, to file a legal action against the specific unit. The board may not delegate that decision to an attorney or a manager, and an action filed without evidence of that vote must be dismissed.',
  Connecticut: 'Conn. Gen. Stat. §47-258(m) bars an action to foreclose the lien unless the unit owner owes a sum equal to at least two months of common expense assessments.',
  Delaware: '25 Del. C. §81-316(m) bars a foreclosure action unless the unit owner owes at least 3 months of common expense assessments and the executive board expressly votes to commence the action against that unit.',
  // 2026 年 SB 406（Act 715）2027-01-01 起只改了业主协会法的 §44-3-232(c)，公寓 §44-3-109(c) 没改（读过州长签署版 2026-12-24）。见下面 georgiaForeclosure。
  Maryland: 'Md. Code, Real Prop. §14-204(d)(2) allows a governing body to foreclose only if the damages secured by the lien consist of delinquent assessments and interest plus limited costs and fees, and do not include fines or the fees and costs of recovering fines.',
  Vermont: '27A V.S.A. §3-116(m) bars a foreclosure action unless the unit owner owes at least three months of common expense assessments and the executive board votes to commence the action against that unit.',
  Washington: 'RCW 64.90.485(22) bars a foreclosure action unless the owner owes at least the greater of three months of assessments or $2,000 of assessments, and the board approves the action specifically against that unit.',
  'North Carolina': 'N.C. Gen. Stat. §47F-3-116(f) (and §47C-3-116(f) for condominiums) bars foreclosure unless the executive board votes to commence the proceeding against the specific lot or unit.',
};
function georgiaForeclosure(kind, today) {
  const condo = 'O.C.G.A. §44-3-109(c) bars a foreclosure action on an assessment lien unless the amount of the lien is at least $2,000.00.';
  if (kind === 'condo') return condo;
  const raised = 'the lesser of $4,000.00 or 12 months of regular assessments, and not less than $2,000.00, without counting fines or other fees';
  const poa = 'If this community is under the Georgia Property Owners\' Association Act: ';
  return today >= '2027-01-01'
    ? `${poa}O.C.G.A. §44-3-232(c), as amended by Senate Bill 406 (2026), bars a foreclosure action on the lien unless it reaches ${raised}.`
    : `${poa}O.C.G.A. §44-3-232(c) bars a foreclosure action on an assessment lien unless the amount of the lien is at least $2,000.00. From January 1, 2027, Senate Bill 406 (2026) raises that to ${raised}.`;
}

/** 起诉或止赎时，该州法律要求协会先满足的条件（没读到原句的州返回空串）。 */
export function foreclosureConditions(state, kind = 'hoa', today = fineToday()) {
  const v = FORECLOSE[state];
  const text = state === 'Georgia' ? georgiaForeclosure(kind, today) : typeof v === 'string' ? v : v?.[kind === 'condo' ? 'condo' : 'hoa'];
  return text ? `If the association is seeking to foreclose on its lien: ${text} Please confirm in writing that it has met that condition.` : '';
}

// 把账户交给律师、催收公司，或登记留置权，要不要董事会先投票（读帖 2026-12-23，科罗拉多 16zcs2y：物业把 108 户交给律师，董事们在会上说不知情，还要物业当晚停下）。
// 这一步是董事会的权力。投过票，纪要里就有；没投过，董事会自己就能收回来，比跟律师争有用。只写读过原句的两州，其余州只请董事会拿出决定、排进下次会议。
const BOARD_VOTE = {
  Colorado: 'Under C.R.S. §38-33.3-209.5(1.7)(a)(II), a delinquent account may be referred to a collection agency or attorney only if a majority of the board votes to refer it in a recorded vote at a meeting, and a management company may not refer it without that vote.',
  California: 'Under Civil Code §5673, the decision to record a lien for delinquent assessments may be made only by the board, by a majority vote in an open meeting, and may not be delegated to an agent of the association.',
};
/** 催收或起诉时的两条：拿出董事会的投票；排进下次董事会会议，由董事们决定要不要撤回。 */
export function boardVoteAsks(state) {
  return [
    `Send me the minutes that show when the board voted to send my account to a collector or lawyer${state === 'California' ? ' or to record a lien' : ''}, and how each director voted.${BOARD_VOTE[state] ? ` ${BOARD_VOTE[state]} If there was no such vote, please withdraw that step and remove the fees that came from it.` : ' If there was no vote, tell me who decided it and under what written authority.'}`,
    'To the directors: this decision is yours, not the manager\'s or the lawyer\'s. Please put my account on the agenda of the next board meeting, tell me the date, and vote on whether to continue. Until then, please tell the lawyer or collector in writing to pause.',
  ];
}

/** 已经谈好晚点交或分期交，对方现在却要一次付清。 */
export const planBroken = (/** @type {unknown} */ said) => {
  const s = String(said ?? '').replace(/\u2019/g, "'");
  return /\b(?:(?:was told|they said|they told (?:me|us)|he said|she said|agreed|allowed|let (?:me|us)|approved|arranged|set up)\b[^.!?\n]{0,80}\b(?:pay|paid|payments?|half|rest|balance|installments?)\b[^.!?\n]{0,60}\b(?:by|until|before|over|monthly|each month|a month|end of)\b|(?:have|had|on) an? (?:written |agreed )?payment (?:plan|agreement))/i.test(s)
    && /\b(?:demand\w*|now (?:they |he |she |the \w+ )?(?:want|wants|say|says|require)|all at once|immediately|right away|in full|bring (?:my|our|their|the) balances?|pay the (?:other half|rest|remaining|balance) (?:now|today))\b/i.test(s);
};
export const PROBLEMS = {
  misapplied: 'A payment was applied to the wrong charge',
  missing: 'I paid, but they say they did not get it (or autopay stopped)',
  fees: 'Late fees or interest I should not owe',
  blamed: 'They charge me for something I did not do (dumped items, damage, a mess)',
  chargeback: 'A charge for damage or repairs I dispute',
  otherunit: 'They want me to pay for damage or repairs inside another owner\'s unit',
  delay: 'A repair costs more because they took so long',
  newfee: 'A new fee or charge I was never told about',
  unbilled: 'They want old amounts I was never billed for',
  prior: 'They want money the previous owner owed',
  plan: 'I want a payment plan',
  agreed: 'We agreed on a payment plan or a later date, and now they want it all at once',
  collection: 'My account was sent to a collection agency or lawyer',
  cleared: 'I paid the collector and want it in writing that this is closed',
  lawsuit: 'I got court papers (a lawsuit or foreclosure)',
  nopay: 'They will not take my payment or tell me what I owe',
  closing: 'A disputed charge is on my closing statement or holding up a sale',
  notmember: 'They say my home is in the HOA and I do not believe it is',
  sold: 'I sold the home and they took a payment after that',
  owed: 'They hold money of mine and have not returned it (credit, overpayment, deposit)',
};

// 2026-12-12 新泽西 1yh5ybf：滞纳金 $700，交了 $1,400 没人回，一年后被律师提起止赎，发邮件没人答。
// 最要命的不是信怎么写，而是法院文书有自己的答辩期限，写信、交钱都不会让它停。只对核过的州写天数。
const ANSWER_DAYS = { 'New Jersey': 'In New Jersey you generally have 35 days from the day you were served to file an Answer.' };
/** 收到法院文书时先说的话（网页和回信都用）。 */
export function courtWarning(state) {
  return [
    'Court papers have their own deadline. Letters and payments do not stop it.',
    ANSWER_DAYS[state] || 'Your summons says how many days you have to file an answer.',
    'File the answer before that day, even without a lawyer. If you miss it, you can lose by default.',
    'Ask a legal aid office, a law school clinic or a lawyer now. Ask what they can do by phone.',
  ];
}

// 有人上门送传票，法院却查不到案子（读帖 2026-12-23，科罗拉多 1s98fvk）：业主认定官司是假的，只跟律所争账。
// 科罗拉多县法院规则 303(a)：“The complaint must be filed within 14 days of the service of the summons.” 送达就能起头，法院那时还没有记录。
// 别的州没有逐州读，只说“可能还没登上去”，不说一定。躲着不收，最后缺席判决吃亏的是业主。
const SERVE = /\bprocess server\b|\bserv(?:e|ed|ing)\b[^.]{0,60}\b(?:summons|complaint|court papers|lawsuit)\b|\bsummons\b/i;
/** 经过里有人来送传票，而业主没说自己已经收到法院文书。 @param {string} state @param {string} details */
export function summonsWarning(state, details) {
  if (!SERVE.test(String(details || ''))) return null;
  return `Someone trying to give you a summons can mean a real case, even if the court has no record of it yet.${state === 'Colorado' ? ' In a Colorado county court a case can begin when the papers are handed to you, and the complaint may be filed up to 14 days after that (Colorado Rules of County Court Civil Procedure, Rule 303(a)).' : ''} Take the papers when they come. They show the court and your deadline to answer, and disputing the bill does not stop that deadline.`;
}

const TAG = /\[FG-AC-([a-z0-9]{6,12})\]/i;

export function accountDisputeReference(subject) {
  return String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
}

// 2026-12-10 jimmy：信应由业主直接发给董事会和物业（抄送我们），不是先发给我们、我们回信、业主再转发。
// 新版首页在网页上直接生成信，主题："Account dispute — Tennessee HOA [FG-AC-…]"；收到抄送即记成已寄出。
export function parseDirectAccountSubject(subject) {
  const m = stripForward(subject).match(/^Account dispute\s*[—–-]\s*(.+?)\s+(condo|HOA)\s*\[FG-AC-[a-z0-9]{6,12}\]\s*$/i);
  if (!m || !accountLaw(m[1].trim())) return null;
  return { state: m[1].trim(), kind: m[2].toLowerCase() === 'condo' ? 'condo' : 'hoa' };
}

export function directSentAck(ref, sentOn, due) {
  return {
    subject: subjectFor(ref, 'Got it: your letter is on record'),
    body: `We see your letter went out on ${sentOn}.\n\nNo written answer by ${due}? We email you a follow-up letter the next day.\n\nReply DONE when it is fixed.\n\nFretGone`,
  };
}

/** 只认首页草稿的原始主题："HOA account dispute — Tennessee HOA [FG-AC-…]"。 */
export function parseAccountDisputeSubject(subject) {
  const s = String(subject || '').trim();
  if (!accountDisputeReference(s)) return null;
  const m = s.match(/^HOA account dispute\s*[—–-]\s*(.+?)\s+(condo|HOA)\s*\[FG-AC-/i);
  if (!m || !accountLaw(m[1].trim())) return null;
  return { state: m[1].trim(), kind: m[2].toLowerCase() === 'condo' ? 'condo' : 'hoa' };
}

export function parseAccountDisputeBody(body) {
  const lines = String(body || '').replace(/\r\n?/g, '\n').split('\n');
  const isLabel = (l) => /^\s*[A-Z][^:\n]{0,80}:/.test(l);
  const field = (label, max = 200) => {
    const i = lines.findIndex(l => new RegExp(`^\\s*${label}:`, 'i').test(l));
    if (i < 0) return '';
    let value = lines[i].replace(new RegExp(`^\\s*${label}:[ \\t]*`, 'i'), '').trim();
    for (const next of lines.slice(i + 1)) {
      if (!next.trim() || isLabel(next) || /^\s*[>-]/.test(next)) break;
      value = `${value} ${next.trim()}`.trim();
    }
    return value.length > max ? '' : value;
  };
  // 业主保留的那几行勾选项（删掉不适用的）；一行都没留就当他什么都没选。
  const problems = Object.entries(PROBLEMS)
    .filter(([, label]) => lines.some(l => l.replace(/^\s*[-*•]\s*/, '').trim().toLowerCase() === label.toLowerCase()))
    .map(([k]) => k);
  return {
    problems,
    details: field('Details[^:]*', 1500),
    hoaName: field('HOA name'),
    name: field('Your name', 100),
    home: field('Your home[^:]*', 150),
  };
}

const subjectFor = (ref, what) => `${what} [FG-AC-${ref}]`;

const NO_NOTICE = /never (received|got|saw|were given|was given)|no notice|not notified|without (any )?notice|were not told|was not told|nobody told|没(有)?收到通知/i;

// 房子已经卖了，自动扣款没停，会费又被扣走一笔（2026-12-23 读帖 q6am6h；另有 1ss7arc）。
// 协会说没有过户文件，先扣着钱不退。它要一份证明并不过分，所以信里直接附上写着成交日期的那一页，请它要别的就点名。
// 这个月的会费本来该新业主交：钱要么退给我，要么记在新业主名下并书面告诉我，我去和新业主结。两边都不吃亏。
// 不引法条；以前网站把这件事当成“正要过户、账目有争议”，信里写成“请过户公司暂扣”“我准备付清欠款”，全不对。
const AFTER_SALE = ['closing', 'nopay', 'misapplied', 'missing', 'owed'];
const soldOnly = (problems) => problems.includes('sold') && problems.every((x) => x === 'sold' || AFTER_SALE.includes(x));

export function soldLetter(p) {
  const home = p.home || 'my home in the community';
  return [
    p.hoaName ? `To the Board of Directors and the manager, ${p.hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I sold ${home}${p.soldOn ? `. The sale closed on ${p.soldOn}` : ''}. After the sale, ${p.amount ? `${p.amount} in dues` : 'a dues payment'} still came out of my account by mistake.`,
    ...(p.details ? ['', `What happened: ${tidyDetails(p.details, p.name)}`] : []),
    '',
    'Please:',
    '1. Return that payment to me within 14 days. If you have already credited it to the new owners, tell me in writing the amount and the period it covers, so that I can settle it with them.',
    '2. Use the attached page of my closing papers as proof of the sale and its date. If you need another document before you can refund me, tell me which one.',
    '3. Take no more payments from my account for this home, and confirm that no dues after the sale will be charged to me.',
    '',
    'If the payment is neither returned nor credited, I may ask a small claims court to order its return.',
    ...(p.name ? ['', p.name] : []),
  ].join('\n');
}

/** 给新业主的便条：同一个月的会费别付两遍；协会要是记在他名下，请他把这笔还给我。 */
export function newOwnersNote(p) {
  return [
    'Hello,',
    '',
    `I am the previous owner of ${p.home || 'your home'}. My old automatic payment still went through after the sale, so I paid ${p.amount ? `${p.amount} of dues` : 'a dues payment'} for a time when the home was already yours.`,
    '',
    'I have asked the association to return it to me. If it credits the payment to your account instead, could you please send me that amount? If it asks you for the same dues, you can tell it about this payment, so that nobody pays twice.',
    '',
    'Thank you.',
    ...(p.name ? ['', p.name] : []),
  ].join('\n');
}

/**
 * 过户前冒出一笔争议款：给过户公司的一页（读帖 1bec1co，2026-12-23）。只在给协会的信里说一句“请先扣着”不够，
 * 过户公司要的是各方能签的条件：扣多少、为什么、什么时候放、剩下的归谁。
 * 过户公司是中立的，不能只听卖家的，所以写成请它发给协会和买家一起签；谁都不因此认账。60 天是给各方改的起点，不是法律期限。
 */
export function escrowNote({ details = '', hoaName = '', home = '', name = '' } = {}) {
  const what = String(details).replace(/\s+/g, ' ').trim();
  const hoa = hoaName || 'the association';
  return [
    'To the title or closing agent',
    '',
    `${home ? `I am the seller of ${home}.` : 'I am the seller.'} ${hoaName || 'The association'} says an amount must be paid or held at closing, and I dispute it. I want to close on time.`,
    ...(what ? ['', `What happened: ${/[.!?]$/.test(what) ? what : `${what}.`}`] : []),
    '',
    'Please:',
    '1. Tell me whether you found a recorded lien for this amount. If you did, send me a copy. If the amount appears only on the association\'s payoff statement or estoppel certificate, please tell me that.',
    `2. Unless ${hoa} withdraws the amount before closing, ask it and the buyer to agree to hold the amount in your escrow account, so that the sale can close. Tell me today if you, the buyer or the lender need anything else for that.`,
    '',
    'Terms I would sign. Please put them in your own form:',
    '- Amount held: $______, from my proceeds. This is the most that can be taken for this item.',
    '- What it is for: ____________________',
    `- It stays with you. It is not paid to ${hoa} at closing.`,
    `- You pay ${hoa} only what I approve in writing after seeing the invoice and the provision that makes me responsible, or what a court orders.`,
    `- If ${hoa} has not sent those papers within 60 days after closing, the money comes back to me. Anything left over also comes back to me.`,
    `- ${hoaName || 'The association'} confirms in writing that nothing else is owed for the home at closing, or lists it.`,
    '- Signing this does not mean that I owe the amount, or that the association gives up its claim.',
    '',
    'Please do not pay the disputed amount out of my proceeds without my written approval.',
    ...(name ? ['', name] : []),
  ].join('\n');
}

/** 账上有罚款，又已经到了催收、法院或留置。 @param {{ problems: string[], details?: string }} p */
export const finesOwed = (p) => fineDebt(p.details) && !p.problems.includes('sold') && (p.problems.includes('collection') || p.problems.includes('lawsuit') || lienTalk(p.details));

export function letterText(p) {
  if (soldOnly(p.problems)) return soldLetter(p);
  const law = accountLaw(p.state, p.kind) || {};
  const problems = p.problems.length ? p.problems : ['fees'];
  // 已经付给催收公司的，下面那些“找我的付款、先停手”都不对题（2026-12-23，n4d9x4）；有法院文书的仍走下面。
  if (problems.includes('cleared') && !problems.includes('lawsuit')) return clearedLetter({ ...p, details: tidyDetails(p.details, p.name), law: law.collection || '' });
  const details = tidyDetails(p.details, p.name);
  const blamed = problems.includes('blamed');
  // 追多年前的钱时，只要两年的明细不够用。
  /* 被冤枉的那几条已经要了账单、依据和去掉利息后的对账单，只有这笔账时不再另要两年明细、不再单独争利息。 */
  const onlyBlamed = blamed && problems.every((x) => ['blamed', 'chargeback', 'newfee', 'fees'].includes(x));
  const asks = onlyBlamed || problems.every((x) => x === 'delay') || problems.every((x) => x === 'notmember' || x === 'otherunit' || x === 'chargeback') && problems.some((x) => x !== 'chargeback') ? [] : [`Send me an itemized statement ${problems.includes('unbilled') || problems.includes('prior') ? 'going back to the first amount you are asking for' : 'for the last 24 months'}. Show every charge, every payment, and how each payment was applied.`];
  if (problems.includes('misapplied')) asks.push(`Correct how my payment was applied. Reverse any late fee or interest caused by the error.${law.order ? ` ${law.order}` : ''}`);
  // 读帖 2026-12-19：钱付了对方说没收到（11llrwu 换物业后查无此款；14gkvcs 物业被收购、自动扣款停了，直接收到催收；1dyl676 一张 85 元的支票没收到，律师费叠到 1400；
  // 1jg523x、1rgab9g、zkgzqt、vzxnas）。多半是换物业或付款公司的问题，所以请对方去那两处查。支票真没兑现的话本金还是要付，只请免掉由此来的费用，不说“我不欠”。
  if (problems.includes('missing')) asks.push(
    'Look for my payment in your records, with the payment company, and with the former manager if the manager changed. Tell me in writing what you found. I can send my bank record or receipt.',
    'If it was received, credit it on the date I paid. If it never arrived, tell me the amount without any added fees and how to pay it. Either way, please remove the late fees, interest and legal costs that came only from this.',
  );
  // 付款没收到时，滞纳金在上面那条里已经请他去掉了，不重复说。
  // 读帖 2026-12-19：几年没寄过账单，忽然要一大笔（13w66ph 子协会从来不收，换人后要几千；18xphdz 燃气费两年没寄账单；13y35u0、18z7fb）。会费本身照付，只请免掉没通知那段时间的费用、分期。
  // 从没寄过账单的旧会费（old-dues.mjs，2026-12-23 读帖 1pxf09r）：先要每一年的预算和表决，再看太久以前的还能不能追。
  if (problems.includes('unbilled')) asks.push(...oldDuesAsks({ state: p.state, condo: p.kind === 'condo' || p.home_kind === 'condo', today: p.today }));
  // 前任业主的欠款（158lguw、ovwu7f、1dnyb5c、1wyka2a 拿我的付款去冲、15ifd3y 过户时弄错）。新业主要不要付，各州各章程不同，没读到依据，不写“我不用付”；请它拿出过户时给的结清单。
  if (problems.includes('prior')) asks.push(
    'Show me which of these amounts are from before I owned the home, and stop applying my payments to them.',
    'Send me the payoff statement or certificate the association gave for my purchase, and show how the amounts in it were paid. If an amount was left out of it, tell me the provision that makes me responsible for that amount.',
  );
  if (problems.includes('fees') && !onlyBlamed && !problems.includes('missing') && !problems.includes('unbilled')) asks.push(p.details ? 'Reverse the late fees and interest described above, or show me the rule and the missed payment behind each one.' : 'Reverse any late fees and interest that are not supported, or show me the rule and the missed payment behind each one.');
  // 他说从没收到涨价或欠费的通知：滞纳金站不站得住，就看通知是怎么发的。证据在协会手里，请它拿出来（2026-12-23 伊州帖：通知只挂在网站里）。
  if (problems.includes('fees') && NO_NOTICE.test(p.details || '')) asks.push(NOTICE.howSent);
  if (!onlyBlamed && lateAsk(p, problems)) asks.push(lateAsk(p, problems));
  // 读帖 ux6m5l（2026-12-23）：楼上热水器漏水，协会替楼下修了屋里，自己定了两家各担多少，要直接向楼上收钱。同类帖子约二十个。
  // 证据和修理记录在协会手里，又正在拆，所以先要依据、分摊的算法、留证据；真有责任的，请对方把索赔交过来，好转给保险公司。不说“我没有责任”。
  // 加州 §5855、§5725(a) 原文只讲修公共部分的钱，不能拿来当修别人屋里的依据，也不能说它禁止。
  if (problems.includes('otherunit')) {
    asks.push('Show me the provision of the governing documents that lets the association charge me for repairs inside another owner\'s unit. If the association did the work because that owner did not, show me who that provision says pays for it.');
    asks.push('Send me what your decision on the cause is based on: every plumber\'s and restoration company\'s report, the dated photos and readings, and the invoices. Show which damage you say came from my unit, which was already there, who decided the split and how it was calculated.');
    asks.push('Keep the damaged materials, or dated photos of them before they are removed, and tell me when my insurance company can inspect.');
    asks.push('If the other owner or an insurance company has a claim against me, please have them send it to me in writing with their insurer\'s name and claim number, so that I can give it to my insurance company.');
    asks.push(`If any part of the charge is for common area, list that part separately.${law.chargeback ? ` ${law.chargeback}` : ''}`);
  } else if (blamed) {
    // 已经收了钱、他说不是他干的：不再问“收钱之前先给我看”，也不用再问新费用凭哪条（2026-12-23 读帖 15kqdjf）。
    asks.push(...blamedAsks({ due: human(addDays(p.today || fineToday(), BLAMED_DAYS)), law: law.chargeback || damageChargeLaw(p.state, p.home_kind) }));
  } else if (problems.includes('chargeback')) {
    asks.push(`Before any damage charge is made or voted on, send me the invoice, the evidence that my household caused it, and the rule that allows it. Then give me a chance to respond.${law.chargeback ? ` ${law.chargeback}` : ''}`);
    // 2026-12-10 重读 IL 车碰门禁案：证据会消失（监控通常几周就被覆盖），先要求保全，比事后要发票更要紧。
    asks.push('Tell me in writing whether the damaged item is common area or part of my separate unit, and give me the page of the governing documents that says so. If the association\'s own plumber or contractor found the cause, send me that written report.');
    asks.push('Keep all evidence: camera recordings, gate or access logs, and the repair company\'s notes and photos. Cameras often record over footage within weeks.');
  }
  // 2026-12-16 覆盖地图缺口七（约 73 个帖子：搬出费、租赁管理费、租赁申请费这类新收的钱）。不引任何法条，只要授权依据、通过日期、算法和通知。
  if (problems.includes('newfee') && !blamed) asks.push('Show me the provision of the governing documents that authorizes this fee, the date the board adopted it, how the amount was calculated, and how owners were told before it took effect. Please do not collect it until then.');
  // 2026-12-23（r/fuckHOA qik8zo：车库板坏了，六月就拿到八百元的报价；协会说由它来办，拖了四个月又叫他自己办，涨到一千一，原色缺货还要另花四百喷漆）。
  // 修理本来归他出钱，这一点不争；只争它接过去以后多出来的那一截。给两个收场的办法，也请它拿出当初由它来办的依据。
  if (problems.includes('delay')) asks.push(
    'The original price was mine to pay, and I will pay it. Please cover only the difference: the higher price and any added work, such as painting, that came after the association took the job over or told me to wait. I attach the first quote and the new one.',
    'If you do not agree, send me your own dates: when you received my first request, when the board decided the association would do the work, when it asked for bids, and when it handed the job back to me. Tell me the provision under which it took the job over.',
    'Meanwhile, confirm in writing what I may do now: the vendor, the panel or part and the color, so that no more time is lost and no notice follows. If other homes need the same repair, ask the vendor for one price for all of us.',
  );
  // 已经谈好分期或晚点交，司库又上门要一次付清（2026-12-23，xd2zfo）：再“请给我一个分期”，等于自己把谈好的作废了。
  if (problems.includes('agreed')) asks.push('Confirm in writing the payment dates we agreed on, described above. I am keeping to them, and I will pay on time. If the board says they have changed, send me the decision that changed them, with its date, and the section that allows it.');
  if (problems.includes('plan') && !problems.includes('agreed')) asks.push(law.plan || 'Offer me a written payment plan, with the monthly amount and the number of months.');
  // 2026-12-11 晚 佐治亚 1yhduq8：年费 $350 晚交，交给律师后付了 $1,025、又付 $4,500，还在追加 $2,500，业主问"什么时候是个头"。
  // 要一张写明「付清这个数就结案」的书面结清单，每一笔律师费和成本都列出来。
  if (problems.includes('collection')) asks.push('Send me a written payoff statement: the total that closes my account, with every attorney fee and cost listed separately, and a written confirmation that paying it ends the collection.');
  if (problems.includes('lawsuit')) asks.push('A court case has been filed. Show how every payment I made was credited, and tell me in writing what you will file to end the case and to release any lien or lis pendens once the correct amount is paid.');
  if (problems.includes('lawsuit') && foreclosureConditions(p.state, p.kind)) asks.push(foreclosureConditions(p.state, p.kind, p.today));
  // 欠的里头有罚款，又走到律师、留置或法院：罚款是怎么来的、能不能拿来拍卖房子，一并问清（fine-debt.mjs，2026-12-23 读帖 1xt8kcc）。
  if (finesOwed(p)) asks.push(...fineDebtAsks({ state: p.state, condo: p.kind === 'condo', details: p.details }));
  if (problems.includes('collection') || problems.includes('lawsuit')) asks.push(...boardVoteAsks(p.state));
  // 2026-12-18 整堆读欠费被起诉 38 帖：很多人是想交而交不进去（网站封了、主席不收、律师不回电话）。
  if (problems.includes('nopay')) asks.push('I am ready to pay what I owe. Within 7 days, tell me in writing the exact payoff figure and how and to whom to pay it. If you will not accept a payment, say so in writing and give the reason.');
  // 2026-12-19 整篇读“过户前冒出争议款项”14 帖：卖家要按时过户又不想认账。把过户公司拉进来：争议款暂扣，不直接付给协会。
  if (problems.includes('closing')) asks.push(SALE.payoffAsk, 'To the title or closing agent, copied: if you are able to, please hold the disputed amount in escrow instead of paying it to the association, until the association shows the basis for it.');
  // 读帖 2026-12-20：协会拿着业主的钱不还——换物业后账上结余 4000 刀三个月不退（196zpyu）、装修押金被扣（1xchs52）、错罚的钱要退（1ae0pzt）。
  // 要结余来历、退款日期；扣着不退要说依据。小额法庭是业主自己能走的下一步，不保证结果。
  if (problems.includes('owed')) asks.push('Return the money of mine that you are holding within 14 days. Send with it a statement showing how the balance arose. If you keep any part of it, tell me the amount, the provision that allows it and the facts you rely on. If it is not returned, I may ask a small claims court to order it.');
  // 读帖 2026-12-20（约 18 帖）：买房时说不属于协会，后来收到账单、有人上门要钱（1dl7mqn）。协会约束靠登记在这块地上的文件，
  // 所以只要对方拿出登记号和覆盖本地块的那一页；不替业主断言“我不属于”。
  if (problems.includes('notmember')) asks.push(
    'Send me the recorded document that makes my property subject to the association: the declaration or supplement that covers my lot, with its recording date and number, and the page that names or maps my lot.',
    'Until you have sent it, please do not bill, fine, refer to collection or record a lien against me. I am checking the county records and my title documents.',
  );
  if (problems.includes('sold')) asks.push('I have sold this home. Return the payment you took after the sale within 14 days, or tell me in writing that it was credited to the new owners, with the amount and the period. The attached page of my closing papers shows the date of the sale.');
  if (claimsExempt(p.exempt, p.details)) asks.push(exemptionAsk(p.state, p.kind));
  // jimmy 2026-12-11：不填也能直接发，信里不留 [方括号]，没填就整句省掉。
  return [
    p.hoaName ? `To the Board of Directors and the manager, ${p.hoaName}` : 'To the Board of Directors and the manager',
    '',
    p.home ? `I am writing about my account for ${p.home}.` : 'I am writing about my account.',
    ...(p.details ? ['', `What is wrong: ${details}`] : []),
    '',
    'Please:',
    ...asks.map((a, i) => `${i + 1}. ${a}`),
    '',
    // 只是要回自己的钱时，没有“争议款项”可言。
    ...(problems.every((x) => x === 'owed' || x === 'notmember') ? [] : [
      'Until this is resolved, please treat the amounts I dispute as disputed:',
      '- No new late fees or interest on them.',
      problems.includes('lawsuit') ? '- No further collection steps while you check the account.' : '- No collection and no lien.',
      '- List them as disputed on any resale or payoff statement.',
    ]),
    ...(law.collection && !problems.every((x) => x === 'notmember') ? ['', law.collection] : []),
    '',
    // 加州：下一步不用对方配合，写进信里。
    ...(p.state === 'California' ? [CA_NEXT, ''] : []),
    problems.includes('closing') ? 'Please reply in writing within 3 business days, because the closing date is near. If a disputed amount is taken at closing anyway, I will ask a small claims court to order it returned.' : blamed ? 'I will keep paying my regular dues. I will not pay this charge without proof, because whoever asks for the money has to show that I caused the cost.'
      // 已经有法院案子：30 天才回信可能晚于开庭日，付清撤案的机会就过了（读帖 1xoudux：开庭前要付清，对方不给分期）。
      : problems.includes('lawsuit') ? 'A court case is open, so please reply in writing within 5 business days, and before my court date.' : 'Please reply in writing within 30 days.',
    ...(p.name ? ['', p.name] : []),
  ].join('\n').replace(/\n{3,}/g, '\n\n');
}

/**
 * 寄给催收公司 / 律所的那封（2026-12-10 重读 TX $300 年费欠到 $7k 案：真正在收钱的是催收方，信要直接给它）。
 * 联邦 FDCPA：第三方催收公司收 HOA 欠费时适用（Mashiri v. Epsten Grinnell & Howell, 9th Cir. 2017 等）；
 * 收到第一次催收通知后 30 天内书面异议，催收方在寄出核实材料前必须停止催收（15 U.S.C. §1692g(b)）。
 */
export function collectorLetter(p) {
  const law = accountLaw(p.state, p.kind) || {};
  return [
    p.hoaName ? `To the collection agency or law firm collecting for ${p.hoaName}` : 'To the collection agency or law firm collecting for my homeowners association',
    '',
    p.home ? `Re: the account for ${p.home}` : 'Re: my homeowners association account',
    '',
    'I dispute this debt and request verification under 15 U.S.C. §1692g(b). Please send me:',
    '1. An itemized statement of every amount you claim, with the date and reason for each.',
    '2. Assessments listed apart from late fees, interest, collection costs and attorney fees.',
    '3. The name of the creditor, and your authorization to collect for it.',
    '4. Any notice the association sent me before referring the account to you.',
    ...(finesOwed(p) ? fineDebtCollector({ state: p.state, condo: p.kind === 'condo' }) : []),
    '',
    'Until you mail me verification, please stop collection, as the law requires after a timely dispute.',
    'Do not report this debt as undisputed or record a lien in the meantime.',
    ...(p.problems.includes('lawsuit') ? ['', 'A court case has been filed. Please also send the case number, how my payments were credited against the amount claimed, and what you will file to end the case and release any lis pendens once the correct amount is paid.', 'This letter is not my answer to the court and does not give up any defense.'] : []),
    ...(lateAsk(p, p.problems) ? ['', `This is also what I asked the association: ${lateAsk(p, p.problems)}`] : []),
    ...(law.collection ? ['', `${law.collection} If that notice was not sent, I do not owe your fees.`] : []),
    '',
    'Please reply in writing to this email address.',
    ...(p.name ? ['', p.name] : []),
  ].join('\n');
}

export function buildAccountDisputeEmail(ref, p) {
  return {
    subject: subjectFor(ref, `Your ${p.state} HOA account letter`),
    body: [
      'Here is your letter. Send it from your own email to the board and the management company, and keep a copy. Attach the payment receipt or the charge notice if you have one.',
      '',
      '---',
      letterText(p),
      '---',
      ...(p.problems.includes('lawsuit') ? ['', 'IMPORTANT, do this first:', ...courtWarning(p.state).map(x => `- ${x}`)] : []),
      ...(p.problems.includes('collection') || p.problems.includes('lawsuit') ? [
        '',
        'Because a collection agency or lawyer is involved, send this second letter to them too, within 30 days of their first notice to you if you can (that deadline matters):',
        '',
        '---',
        collectorLetter(p),
        '---',
      ] : []),
      ...(p.problems.includes('chargeback') ? ['', 'Today, if you can: take your own photos and measurements of the place it happened (for example the posted clearance height), with the date.'] : []),
      '',
      'Then reply to this email:',
      '- SENT when you have sent it (add the date if it was not today, like SENT 2026-12-10). If they stay silent for 30 days, we will send you a follow-up letter.',
      '- DONE when it is fixed.',
      '',
      'Keep paying the amounts you do not dispute, on time. That keeps the dispute about the disputed amounts only.',
      '',
      'General information, not legal advice.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

export function parseAccountReply(text, today) {
  const first = String(text || '').split('\n').map(l => l.trim()).find(Boolean) || '';
  if (/^(done|fixed|resolved|settled|closed|paid)\b/i.test(first)) return { kind: 'done' };
  const sent = first.match(/^sent\b[\s:,-]*(.*)$/i);
  if (!sent) return null;
  if (!sent[1].trim()) return { kind: 'sent', date: today };
  const date = parseDate(sent[1], today);
  return date && date <= today ? { kind: 'sent', date } : { kind: 'bad_date' };
}

export function sentAck(ref, sentOn, due) {
  return {
    subject: subjectFor(ref, 'Noted: your account letter'),
    body: `Noted. You sent your letter on ${sentOn}. If you have no written answer by ${due}, we will email you a follow-up letter the next day.\n\nReply DONE when it is fixed.\n\nFretGone`,
  };
}

export function badDateReply(ref) {
  return { subject: subjectFor(ref, 'Which date?'), body: 'We could not read that date. Reply SENT with the date, like SENT 2026-12-10, or just SENT if it was today.\n\nFretGone' };
}

export function doneReply(ref) {
  return { subject: subjectFor(ref, 'Closed: your account dispute'), body: 'Good. We closed this and will not email you about it again.\n\nFretGone' };
}

// 房子有按揭的话，放贷方自己在这套房子上有利益：把它拉进同一件事。不写法律结论。
export function lenderLetter(c) {
  return [
    'To my mortgage servicer',
    '',
    `My homeowners association${c.hoa_name ? `, ${c.hoa_name},` : ''} is pursuing an amount on my account${c.home ? ` for ${c.home}` : ''} through collection, a lien or a court case. I wrote to them on ${c.letter_sent_on} and have no written answer.`,
    'Please tell me in writing: what you need from me, whether you can contact the association about it, and whether you would pay or advance any amount, and on what terms.',
    ...(c.owner_name ? ['', c.owner_name] : []),
  ].join('\n');
}

export function followUpEmail(ref, c) {
  if (soldOnly(c.problems || [])) return {
    subject: subjectFor(ref, 'No refund yet: send this follow-up'),
    body: [
      `You asked for your payment back on ${c.letter_sent_on}. If you have it, or the new owners settled it with you, reply DONE.`,
      '',
      'If not, send this today, with the page of your closing papers attached again:',
      '',
      '---',
      c.hoa_name ? `To the Board of Directors and the manager, ${c.hoa_name}` : 'To the Board of Directors and the manager',
      '',
      `On ${c.letter_sent_on} I asked you to return a dues payment taken from my account after I sold ${c.home || 'my home'}. I sent proof of the sale. I have no refund and no answer.`,
      '',
      'Please return the payment within 10 days, or tell me in writing that it was credited to the new owners, with the amount and the period. After that, I may file a small claims case for it.',
      ...(c.owner_name ? ['', c.owner_name] : []),
      '---',
      '',
      'Keep both letters, your bank record of the payment and the closing page. They are what a small claims court would ask to see.',
      '',
      ...whereElse(c.state, 'account'),
      '',
      'FretGone',
    ].join('\n'),
  };
  const otherUnit = (c.problems || []).includes('otherunit');
  const blamed = !otherUnit && (c.problems || []).includes('blamed');
  const law = accountLaw(c.state, c.kind) || {};
  return {
    subject: subjectFor(ref, 'No answer yet: send this follow-up'),
    body: [
      `You sent your account letter on ${c.letter_sent_on}. There is no written answer yet.`,
      'If it is fixed, reply DONE.',
      '',
      'If not, send this today, and keep a copy:',
      '',
      '---',
      c.hoa_name ? `To the Board of Directors and the manager, ${c.hoa_name}` : 'To the Board of Directors and the manager',
      '',
      `On ${c.letter_sent_on} I disputed charges on my account${c.home ? ` for ${c.home}` : ''} and asked ${otherUnit ? 'which provision lets the association charge me for repairs inside another owner\'s unit, and for the reports behind that decision' : blamed ? 'what connects the charge to me, for the invoice and for the board\'s decision' : 'for an itemized statement'}.`,
      'I have not received a response.',
      '',
      blamed ? 'Within 10 days, please send them, or take the charge and its interest off my account and send me a statement that shows it. If you do neither, put the charge on the agenda of the next board meeting, tell me the date, and record the vote in the minutes.' : `Please send ${otherUnit ? 'them' : 'the statement'} and your answer within 10 days.`,
      '',
      'Until then, these amounts are disputed:',
      '- No late fees or interest on them.',
      '- No collection and no lien.',
      '- Do not list them as owed on any resale or payoff statement.',
      ...((c.problems || []).includes('fees') && lateFeeAsk(c.state, c.kind, c.today) ? ['', lateFeeAsk(c.state, c.kind, c.today)] : []),
      ...(law.collection ? ['', law.collection] : []),
      ...(c.owner_name ? ['', c.owner_name] : []),
      '---',
      ...((c.problems || []).some((x) => ['collection', 'lawsuit', 'nopay'].includes(x)) ? [
        '',
        'If you have a mortgage, also send this to your mortgage servicer (the address is on your statement):',
        '',
        '---',
        lenderLetter(c),
        '---',
      ] : []),
      ...protestLines(c),
      '',
      'Keep both letters and your receipts. They show you disputed this in writing.',
      '',
      ...whereElse(c.state, 'account'),
      '',
      'FretGone',
    ].join('\n'),
  };
}

/** 收信程序调用：带 [FG-AC-…] 的信。 */
export async function handleAccountDisputeMail({ ref, subject, body, sender }, { db, sendPlain, replyText, mailbox, signed = false, relay = /** @type {((db: any, mail: any) => Promise<boolean>) | undefined} */ (undefined), step = /** @type {((due: { vid: string, id: number }) => unknown) | undefined} */ (undefined) }) {
  if (!sender || sender === mailbox) return;
  // 不是业主本人、发信域名核验过的：可能是对方回信，接回业主那段对话（reply-back.mjs），别的不动。
  if (signed) {
    const [open] = await db`select owner_email, stage from fretgone.account_dispute_case where reference=${ref}`;
    if (open && open.owner_email !== sender) {
      if (open.stage !== 'closed') await relay?.(db, { reference: ref, code: 'AC', owner: open.owner_email, sender, body, signed, mailbox, step });
      return;
    }
  }
  const event = (step, detail) => db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('account_dispute', ${step}, ${ref}, ${detail ?? null})`.catch(() => {});
  const send = (mail) => sendPlain(sender, mail).catch(e => console.error('Account dispute email failed:', ref, e.message));
  const direct = parseDirectAccountSubject(subject);
  if (direct) {
    const today = fineToday();
    // 直接发出去的信里认出是哪类事，跟进时用得上；交不进钱的 10 天就跟进。
    const problems = [['fees', /Reverse\s+(the|any)\s+late\s+fees\s+and\s+interest/i], ['collection', /written payoff statement/i], ['lawsuit', /court case has been filed/i], ['nopay', /ready to pay what I owe/i], ['closing', /a sale is closing/i], ['blamed', /I did not do this\. Tell me what connects it to me/i], ['sold', /credited (it )?to the new owners/i], ['otherunit', /charge me for repairs inside another owner's unit/i]].filter(([, re]) => re.test(String(body))).map(([k]) => k);
    // 有法院案子时信里只给 5 个工作日，跟进不能还等 30 天。
    const due = addDays(today, problems.includes('closing') ? 4 : problems.includes('sold') || problems.includes('blamed') ? 15 : problems.includes('lawsuit') ? 8 : problems.includes('nopay') ? 10 : 30);
    const hoa = String(body || '').match(/^\s*To the Board of Directors and the manager,\s*(.+)$/im)?.[1]?.trim() || '';
    const created = await db`insert into fretgone.account_dispute_case (reference, owner_email, state, kind, hoa_name, problems, stage, letter_sent_on, follow_due)
      values (${ref}, ${sender}, ${direct.state}, ${direct.kind}, ${/^\[.*\]$/.test(hoa) ? null : hoa.slice(0, 120) || null}, ${db.array(problems)}::text[], 'waiting', ${today}, ${due})
      on conflict do nothing returning reference`;
    if (!created.length) return;
    await send(directSentAck(ref, today, due));
    await event('sent_to_board', direct.state);
    return;
  }
  const opening = parseAccountDisputeSubject(subject);
  if (opening) {
    const p = { ...opening, ...parseAccountDisputeBody(body) };
    const created = await db`insert into fretgone.account_dispute_case (reference, owner_email, owner_name, state, kind, hoa_name, home, problems)
      values (${ref}, ${sender}, ${p.name || null}, ${p.state}, ${p.kind}, ${p.hoaName || null}, ${p.home || null}, ${db.array(p.problems)}::text[])
      on conflict do nothing returning reference`;
    if (!created.length) return;
    await send(buildAccountDisputeEmail(ref, p));
    await event('letter_emailed', `${p.state} ${p.problems.join(',') || 'none'}`);
    return;
  }
  const [c] = await db`select * from fretgone.account_dispute_case where reference=${ref} and owner_email=${sender} and stage <> 'closed'`;
  const today = fineToday();
  const r = c && parseAccountReply(replyText(body), today);
  if (!r) return;
  let mail;
  if (r.kind === 'done') {
    await db`update fretgone.account_dispute_case set stage='closed', updated_at=now() where reference=${ref}`;
    mail = doneReply(ref);
  } else if (r.kind === 'bad_date') mail = badDateReply(ref);
  else if (c.stage === 'letter' || c.stage === 'waiting') {
    const due = addDays(r.date, 30);
    await db`update fretgone.account_dispute_case set stage='waiting', letter_sent_on=${r.date}, follow_due=${due}, updated_at=now() where reference=${ref}`;
    mail = sentAck(ref, r.date, due);
  }
  if (mail) { await send(mail); await event(`reply_${r.kind}`); }
}

/** heard：对方回过没有（reply-back.mjs，由收信程序传进来）。回过且 AI 接手了的不发；回过没接手的改发如实的一封。
 *  @param {{ sql: any, sendPlain: (to: string, mail: any) => Promise<unknown>, heard?: (db: any, about: any) => Promise<{ on: string, ai: boolean } | null>, heardMail?: (code: 'AC', ref: string, sentOn: string, on: string) => any }} deps */
export async function accountDisputeClock({ sql, sendPlain, heard, heardMail }) {
  const today = fineToday();
  const late = await sql`update fretgone.account_dispute_case set stage='followup_sent', updated_at=now()
    where stage='waiting' and follow_due < ${today}
    returning reference, owner_email, owner_name, state, kind, hoa_name, home, problems, to_char(letter_sent_on,'YYYY-MM-DD') as letter_sent_on`;
  for (const c of late) {
    const got = await heard?.(sql, { reference: c.reference, code: 'AC', owner: c.owner_email }).catch(e => (console.error('Reply check failed:', c.reference, e.message), null));
    if (got?.ai) continue;
    await sendPlain(c.owner_email, got && heardMail ? heardMail('AC', c.reference, c.letter_sent_on, got.on) : followUpEmail(c.reference, c)).catch(e => console.error('Account follow-up failed:', c.reference, e.message));
    await sql`insert into fretgone.funnel_event (flow, step, ref) values ('account_dispute', 'followup_emailed', ${c.reference})`.catch(() => {});
  }
}
