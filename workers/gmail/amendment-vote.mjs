/* 董事会把章程修改交给全体业主表决（2026-12-23）。
 * 起因：r/HOA 161ta2l，北卡 200 户独栋，董事会想禁短租，还想限出租比例、买来一年内不许租、不许公司出租；16j433y 得州公寓也想改 2015 年的旧文件。
 * 原来网站把董事带去业主用的“请董事会受理”，写出来的信是寄给他自己的。
 * 事情本身：两百户里要一百三十四户点头，没回的都算没点头，所以真正难的是每一户都收到、看懂、交回来。
 * 做法：先问（什么都没定），再正式表决，最后把结果和登记好的全文发给每一户。三封信一个功能，走到哪一步选哪一步。
 * 规矩：1) 每一条单独投，一条不受欢迎的不拖垮别的。2) 限制出租的，信里一定说清现在出租的怎么办；没定就说没定。
 *       3) 正文由律师写，我们不编条文。4) 不说反对的人坏话，说明可以投反对、可以提意见。5) 没过的那条照旧，也要告诉大家。 */
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { amendmentLaw } from './amendment-recorded.mjs';
import { amendmentShare, rentalReach } from './amendment-vote-law.mjs';

export const STAGES = {
  ask: 'Ask first: tell every owner what we are thinking about',
  vote: 'Vote: the final text is ready, send the notice and the ballot',
  done: 'Done: tell every home the result',
};
export const RENTED = {
  lease: 'They may finish the lease that is running now',
  sale: 'They may keep renting on a lease until the home is sold',
  all: 'The limit reaches them too, from the day it takes effect',
  open: 'Not decided yet',
};
const ASK_DAYS = 14;
const RENTED_SAY = {
  lease: 'A home that is rented on a lease today may finish the lease that is running now. After that, the limit applies.',
  sale: 'An owner who rents out a home on a lease today may keep renting it until the home is sold.',
  all: 'The limit also reaches homes that are rented today, from the day it takes effect.',
  open: 'We have not decided what happens to homes that are rented today. If you rent out your home, please tell us how long the lease runs and what you would need.',
};
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const cap = (/** @type {string} */ s) => s.charAt(0).toUpperCase() + s.slice(1);
const sentence = (/** @type {unknown} */ x) => { const s = t(x); return s ? `${cap(s)}${/[!?]$/.test(s) ? '' : '.'}` : ''; };
/** 一行一条；自带的编号和圆点去掉。 */
export const itemsOf = (/** @type {unknown} */ x) => String(x ?? '').split(/\n+/).map((l) => t(l.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, ''))).filter(Boolean).slice(0, 12);
const numbered = (/** @type {string[]} */ xs) => xs.map((x, i) => `${i + 1}. ${sentence(x)}`);
const num = (/** @type {unknown} */ x) => Number(String(x ?? '').replace(/[%,\s]/g, '')) || 0;
const to = (/** @type {string} */ hoaName) => (t(hoaName) ? `To every owner in ${t(hoaName)}` : 'To every owner');
const signed = (/** @type {string} */ name, /** @type {string} */ role) => ['', ...([t(name), t(role)].filter(Boolean).length ? [[t(name), t(role)].filter(Boolean).join(', ')] : []), 'For the board'];

/** @typedef {{ stage?: string, changes?: string, reason?: string, rental?: boolean, shortAll?: boolean, rented?: string, homes?: string, docsPct?: string, voteBy?: string, replyTo?: string, results?: string, recorded?: string, starts?: string, state?: string, condo?: boolean, written?: boolean, hoaName?: string, name?: string, role?: string, today?: string }} VoteFacts */

const shareOf = (/** @type {VoteFacts} */ a) => amendmentShare({ state: a.state, condo: a.condo, docs: num(a.docsPct), homes: num(a.homes), rental: a.rental });
/** 要多少票的一句。 */
export function shareLine(/** @type {VoteFacts} */ a) {
  const s = shareOf(a);
  if (!s) return 'Each change passes only if the share of owners that our declaration requires votes yes.';
  const law = s.cite && !(num(a.docsPct) > 0 && s.n === num(a.docsPct)) ? ` (${s.cite})` : '';
  const several = s.other ? 'A change that limits renting' : itemsOf(a.changes).length > 1 ? 'Each change' : 'The change';
  return `${several} passes only if owners holding ${s.words} of all the votes say yes${law}.${s.homes ? ` With one vote for each home, that is ${s.homes} of our ${num(a.homes)} homes.` : ''} A home that does not answer counts the same as a no.${s.other && itemsOf(a.changes).length > 1 ? ` Any other change needs ${s.other}.` : ''}`;
}
const SHORT = /short[- ]?(?:term|stay)|airbnb|vrbo|vacation rental|transient|nightly|(?:less|fewer|shorter) than (?:\d+|thirty|six) (?:day|night|month)/i;
export const bansShort = (/** @type {VoteFacts} */ a) => a.rental === true && itemsOf(a.changes).some((x) => SHORT.test(x));
/** 董事会说短租一律停，而且当地没有条文拦着，才写进信。 */
const shortLine = (/** @type {VoteFacts} */ a) => (a.shortAll && bansShort(a) && rentalReach(a.state ?? '', a.condo).shortOk ? ' The limit on short stays reaches every home, also one used that way today.' : '');
const rentalLines = (/** @type {VoteFacts} */ a) => {
  if (!a.rental) return [];
  const own = RENTED_SAY[/** @type {keyof typeof RENTED_SAY} */ (a.rented ?? '')] ?? RENTED_SAY.open;
  const law = rentalReach(a.state ?? '', a.condo).letter;
  return ['', law && a.rented === 'all' ? law : `${own}${law ? ` ${law}` : ''}${shortLine(a)}`];
};

const counted = (/** @type {unknown} */ x) => (t(x) ? ` We count the ballots on ${t(x).replace(/^(?:on|by) /i, '')}.` : '');

// 章程写明“签了字的书面文件也能修改”的（2026-12-23，r/HOA 10s72ec 佛州）：签字本身就是通过，不是请董事会付表决的联署。
// 每户一张同意书，逐条勾；没交的算不同意。不引新法条，只按他们章程自己的话。
/** 用户原话里章程是否允许书面签署通过。 */
export const writtenRoute = (/** @type {string} */ said) => /\bwritten (?:instrument|consent|agreement)\b[^.?!]{0,60}\bsigned\b|\bsigned (?:by )?[^.?!]{0,40}\bwritten (?:instrument|consent)\b|\bby written consent\b/i.test(said);

function consentLetter(/** @type {VoteFacts} */ a) {
  const items = itemsOf(a.changes);
  const s = shareOf(a);
  const share = s ? `homes holding ${s.words} of all the votes` : 'the share of owners that our declaration requires';
  const homes = s?.homes ? `, which with one vote for each home is ${s.homes} of our ${num(a.homes)} homes` : '';
  return [
    to(a.hoaName ?? ''), '',
    `We are asking you to sign for ${items.length === 1 ? 'a change' : 'changes'} to our declaration. Our declaration lets it be changed by a written document signed by the required share of owners, so no meeting is needed this way.`, '',
    ...numbered(items), '',
    ...(sentence(a.reason) ? [`Why: ${sentence(a.reason)}`, ''] : []),
    'The exact text that would be recorded is attached. If a line above and the attached text differ, the attached text counts.',
    ...rentalLines(a), '',
    `${items.length === 1 ? 'The change is' : 'Each change is'} adopted only if ${share} sign for it${homes}. A home that does not sign counts the same as a no.`, '',
    `Please read the text, mark the consent form, have the owner or owners on the deed sign it, and return it${t(a.replyTo) ? ` to ${t(a.replyTo)}` : ''}${t(a.voteBy) ? ` by ${t(a.voteBy).replace(/^(?:on|by) /i, '')}` : ''}. If you do not agree, a reply saying so helps us too.`, '',
    'Nothing changes until enough signed forms are in and the signed amendment is recorded with the county. You will hear the result either way.',
    '', ...[t(a.name), t(a.role)].filter(Boolean).join(', ').split('\n'),
  ].join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** 一户一张的书面同意书。 */
function consentForm(/** @type {VoteFacts} */ a) {
  return [
    `Written consent to amend the declaration${t(a.hoaName) ? ` of ${t(a.hoaName)}` : ''}`,
    ...(t(a.replyTo) ? [`Return to: ${t(a.replyTo)}`] : []), '',
    'I am an owner of the home below. I have read the attached text of the amendment. My signature on this written document adopts each change I mark “I approve”.', '',
    ...itemsOf(a.changes).flatMap((x, i) => [`${i + 1}. ${sentence(x)}`, '   ( ) I approve     ( ) I do not approve', '']),
    'Address of the home: ______________________________',
    'Owner’s name, printed: ______________________________',
    'Signature: ______________________________   Date: ______________',
    'Second owner’s name, printed: ______________________________',
    'Signature: ______________________________   Date: ______________',
  ].join('\n').replace(/\n{3,}/g, '\n\n');
}

export function amendmentVoteLetter(/** @type {VoteFacts} */ a = {}) {
  if (a.written && a.stage !== 'done') return consentLetter(a);
  const items = itemsOf(a.changes);
  const one = items.length === 1;
  const today = a.today ?? fineToday();
  const at = t(a.replyTo) ? ` to ${t(a.replyTo)}` : '';
  if (a.stage === 'done') {
    const results = itemsOf(a.results);
    return [
      to(a.hoaName ?? ''), '',
      'Thank you to everyone who voted on the changes to our declaration.', '',
      ...(results.length ? ['The result:', ...numbered(results)] : ['These changes passed:', ...numbered(items)]), '',
      `A change that did not get enough yes votes is not adopted, and the rule we had stays in place.${t(a.recorded) ? ` The amendment was recorded: ${t(a.recorded)}.` : ' The changes that passed take effect once the signed amendment is recorded with the county.'}${t(a.starts) ? ` The new rules apply from ${t(a.starts)}.` : ''}`,
      ...(a.rented && a.rented !== 'open' ? rentalLines(a) : []),
      '', 'The full text is attached. Please keep it with your papers and give it to anyone who rents or buys your home.',
      'If you think a rule reaches your home by mistake, reply to this email and tell us why before anything else happens.',
      ...signed(a.name ?? '', a.role ?? ''),
    ].join('\n').replace(/\n{3,}/g, '\n\n');
  }
  if (a.stage === 'vote') {
    return [
      to(a.hoaName ?? ''), '',
      `The board asks you to vote on ${one ? 'a change' : `${items.length || 'several'} changes`} to our declaration.${one ? '' : ' You vote on each one separately.'}`, '',
      ...numbered(items), '',
      ...(sentence(a.reason) ? [`Why now: ${sentence(a.reason)}`, ''] : []),
      'The exact text that would be recorded is attached. If a line above and the attached text differ, the attached text counts.',
      ...rentalLines(a), '',
      shareLine(a), '',
      `Please fill in the ballot, sign it and send it${at || ' back'}.${counted(a.voteBy)} If a home has more than one owner, send one ballot that you agree on.`, '',
      'You may vote no. Either way, please send the ballot, so that the result is what the community wants.',
      'You will get the result of each change, passed or not. A change that passes is signed, recorded with the county and sent to every home.',
      ...signed(a.name ?? '', a.role ?? ''),
    ].join('\n').replace(/\n{3,}/g, '\n\n');
  }
  return [
    to(a.hoaName ?? ''), '',
    `The board is thinking about asking owners to change our declaration. Nothing is decided, and this is not a vote.${sentence(a.reason) ? ` ${sentence(a.reason)}` : ''}`, '',
    one ? 'What we are considering:' : 'What we are considering. Each one would get its own vote:',
    ...numbered(items),
    ...rentalLines(a), '',
    shareLine(a), '',
    `Please reply${at} by ${human(addDays(today, ASK_DAYS))}:`,
    `1. ${one ? 'Would you vote yes, or no, or are you not sure?' : 'For each number above: yes, no or not sure.'}`,
    '2. What would you change in it, or what have we missed?',
    ...(a.rental ? ['3. Do you rent out your home now? If so, when does the lease end?'] : []), '',
    'After that a lawyer writes the exact text. You will get it, with a ballot, before anything changes. If too few owners want a change, we will leave it off the ballot.',
    ...signed(a.name ?? '', a.role ?? ''),
  ].join('\n').replace(/\n{3,}/g, '\n\n');
}

/** 表决那一步附的选票：一户一张，每条单独勾。 */
export function amendmentBallot(/** @type {VoteFacts} */ a = {}) {
  if (a.written) return consentForm(a);
  return [
    `Ballot${t(a.hoaName) ? `, ${t(a.hoaName)}` : ''}: changes to the declaration`,
    ...(t(a.voteBy) ? [counted(a.voteBy).trim()] : []),
    ...(t(a.replyTo) ? [`Send to: ${t(a.replyTo)}`] : []), '',
    'Mark one box for each change. The exact text is in the attached amendment.', '',
    ...itemsOf(a.changes).flatMap((x, i) => [`${i + 1}. ${sentence(x)}`, '   ( ) Yes, I agree to this change     ( ) No', '']),
    'Address of the home: ______________________________',
    'Owner’s name, printed: ______________________________',
    'Signature: ______________________________   Date: ______________',
  ].join('\n').replace(/\n{3,}/g, '\n\n');
}

/** 改完以后，写给现在出租的业主。 */
export function rentedHomesLetter(/** @type {VoteFacts} */ a = {}) {
  const law = rentalReach(a.state ?? '', a.condo).letter;
  const own = a.rented && a.rented !== 'open' ? RENTED_SAY[/** @type {keyof typeof RENTED_SAY} */ (a.rented)] : '';
  return [
    'To owners who rent out a home', '',
    `The owners voted on new limits on renting.${t(a.starts) ? ` They apply from ${t(a.starts)}.` : ' They apply once the amendment is recorded.'}`, '',
    ...(own && !(law && a.rented === 'all') ? [own] : []), ...(law ? [law] : []), ...(shortLine(a) ? [shortLine(a).trim()] : []), ...(own || law || shortLine(a) ? [''] : []),
    `Please send us these by ${human(addDays(a.today ?? fineToday(), ASK_DAYS))}, so that we count your home correctly:`,
    '1. Whether your home is rented now, and since when.',
    '2. The day the current lease ends.',
    '3. If you take guests for short stays: the last booking you have already confirmed.', '',
    'Until we have looked at your answer, we will not fine you under the new limits for a lease or booking you made before they were recorded. If you think the limit does not reach your home, tell us why.',
    ...signed(a.name ?? '', a.role ?? ''),
  ].join('\n').replace(/\n{3,}/g, '\n\n');
}

/** 页面上给董事会看的提醒。 */
export function voteNotes(/** @type {VoteFacts} */ a) {
  const s = shareOf(a);
  const rec = amendmentLaw(a.state ?? '', a.condo);
  return {
    share: s ? `Plan on ${s.words} of all votes${s.homes ? `, ${s.homes} homes` : ''}${s.cite ? `. ${s.cite} sets the state rule` : ''}.` : 'Look for the amendment section of your declaration. It names the share of owners you need.',
    rental: a.rental ? rentalReach(a.state ?? '', a.condo).note : '',
    recorded: rec ? `Under ${rec.cite}, the amendment ${rec.says}.` : 'Record the signed amendment with the county. An amendment usually counts only after that.',
  };
}
