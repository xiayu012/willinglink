// 马上要发生、做了就没法恢复的事（砍树、拆东西）：请法院先让协会停手，等法官听完两边再说（2026-12-23，起因：加州砍树帖 1crd22n）。
// jimmy 2026-12-23 定的分工：事实类的材料我们全包；起诉状和法律理由由律师写；法院自己有表的州，表里的事实我们先写好。
// 所以这里只写用户说过的事实：交给律师的一页、宣誓用的事实陈述、怎么通知对方、请法院暂停什么（尽量窄）、证据清单、邻居的证人陈述。
// 规矩：
//  1) 不替他断言对方违法、不预测输赢。董事会给过的理由照样写进去：法官迟早会听到，瞒着只会伤自己，对董事会也不公道。
//  2) 暂停的范围只到开庭，并且留安全口子：专业人士书面说马上有危险的，照样可以做。
//  3) 担保金、对方律师费、要先调解这些，用户决定之前就要看到，不放在最后。
// 各州规则和出处见 urgent-stop-states.mjs。
import { URGENT_STATES } from './urgent-stop-states.mjs';

export const urgentRule = (state) => URGENT_STATES[state] || null;

export const PAUSES = {
  work: 'Stop the work described above, by its own crews or anyone it hires.',
  contract: 'Not sign or start any new contract for the same work.',
  evidence: 'Keep what is there now, including cut material, photos, bids, emails and expert reports.',
  notice: 'Give me written notice at least three court days before any work of this kind.',
};
const t = (x) => String(x ?? '').trim();
const bare = (x) => t(x).replace(/[.\s]+$/, '');
const para = (x) => { const s = t(x); return /[.!?]["'”]?$/.test(s) ? s : `${s}.`; };
const LINE = '____________________';
const rows = (x) => t(x).split(/\n|;\s+/).map((s) => bare(s.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ''))).filter(Boolean);

/** 担保金那一段：决定要不要去之前就给他看。 */
export function bondText(state) {
  const r = urgentRule(state);
  if (!r) return 'Many courts make the person asking put up money before the order takes effect. The judge sets the amount.';
  const lose = 'If the judge later decides the order should not have been given, the other side can claim its losses from that money.';
  if (r.bond === 'may') return `In ${state} the judge decides whether you must put up money before the order takes effect, and how much. ${lose}`;
  if (r.bond === 'waive') return `In ${state} you normally have to put up money before the order takes effect, and the judge sets the amount. You can ask to be let off: ${r.waive}. ${lose}`;
  return `In ${state} you have to put up money before the order takes effect, and the judge sets the amount. We did not find a way around it in the rule, so ask the lawyer to propose a small amount and say why. ${lose}`;
}

/** 短期命令能管多久。 */
export function lastsText(state) {
  const r = urgentRule(state);
  if (!r) return 'A first order is short. The judge then hears both sides and decides whether it stays.';
  const first = r.lasts ? `${r.lasts}.` : r.days ? `An order given before the other side is heard lasts up to ${r.days} days unless the court extends it.` : 'The first order is short; ask when the hearing will be, because the rule we read gives no number of days.';
  return `${first} Then the judge hears both sides and decides whether it stays.`;
}

/** 律师费和“要不要先调解”。没读到例外的州，只叫他看自己小区的章程，不说“没有这种要求”。 */
export const adrText = (state) => urgentRule(state)?.adr || 'Some states and many declarations ask for mediation before a lawsuit. Send the lawyer your declaration and ask whether an urgent request can go first.';
export const feeText = (state) => urgentRule(state)?.fee || "In some states, or under some declarations, the side that loses pays the other side's lawyer. Ask what yours says before you file.";

/**
 * 法院有自己的表的州：按表上的题号把答案排好，照着抄（2026-12-23 读过两张表）。
 * 不能像加州表那样直接填进 PDF：犹他 1401GE 是平面打印件，没有可填的格；新泽西的网站不让程序下载原件。
 * 问“凭什么会赢”的那一题留给律师，不替他写。
 */
function formPart(state, d) {
  const or = (x, blank = LINE) => (t(x) ? para(x) : blank);
  if (state === 'Utah') return [
    'PART 7. YOUR ANSWERS FOR UTAH FORM 1401GE, BY QUESTION NUMBER',
    `Question 1, harm that cannot be undone: ${[d.act && `This is about to happen: ${para(d.act)}`, d.next && `The next work is expected ${bare(d.next)}.`, d.harm && para(d.harm)].filter(Boolean).join(' ') || LINE}`,
    `Question 2, why that is worse than what the other side would suffer: ${or(d.wait)}`,
    `Question 3, the public interest: ${LINE}`,
    'Question 4, why you are likely to win: the lawyer writes this one.',
    `Question 5, notice to the other side: ${or(d.told, 'say how and when you told them, from Part 3.')}`,
    'Question 6, children: leave blank.',
    'Question 7, other issues: copy the list in Part 4.',
    'Question 8, deposit: ask the lawyer which box to check. The judge can go without one for a substantial reason.',
    'The form is signed under criminal penalty, so correct anything that is not exactly right. The judge fills in the order, form 1402GE.',
  ];
  if (state === 'New Jersey') return [
    'PART 7. FOR NEW JERSEY FORM CN 10308 (ORDER TO SHOW CAUSE WITH TEMPORARY RESTRAINTS)',
    `Plaintiff: ${bare(d.name) || LINE}`,
    `Defendant: ${bare(d.hoaName) || LINE}`,
    `County: ${bare(d.place) || LINE}`,
    `Notice box: ${t(d.told) ? `the defendant has notice. ${para(d.told)}` : 'check the one that is true: they had notice, they consent, or the harm is immediate and cannot be undone.'}`,
    'Temporary restraints, items A, B and C: copy the list in Part 4.',
    'Final relief, items A, B and C: the lawyer writes these.',
    'Leave the dates, fees and judge blank; the court fills them in. A complaint you have sworn to must go with it.',
  ];
  return [];
}

const list = (xs) => xs.map((x, i) => `${i + 1}. ${x}`);
const sign = (name, extra = []) => ['', 'I declare under penalty of perjury that what I wrote above is true and correct.', '', `Date: ${LINE}`, `Signature: ${LINE}`, `Name: ${bare(name) || LINE}`, ...extra];

/** 整套材料，一份能改的文字。没说过的事整句省掉。 */
export function urgentStopPacket({ state = '', place = '', act = '', next = '', facts = '', harm = '', reasons = '', asked = '', expert = '', rule = '', witnesses = '', proof = '', wait = '', contractor = '', told = '', contact = '', pauses = [], hoaName = '', name = '', home = '' }) {
  const r = urgentRule(state);
  const hoa = bare(hoaName) || 'the association';
  const The = hoa === 'the association' ? 'The association' : hoa;
  const want = (pauses.length ? pauses : Object.keys(PAUSES)).filter((k) => PAUSES[k]).map((k) => PAUSES[k]);
  const saw = rows(witnesses);
  const show = rows(proof);
  const exhibits = [...show, ...saw.map((w) => `Signed statement: ${w}`)];
  const where = [bare(place), state].filter(Boolean).join(', ');
  const need = [
    !t(next) && 'The day the next work is expected',
    !t(harm) && 'Why it cannot be undone afterwards',
    !t(asked) && 'What you asked the board to do, and what it answered',
    !t(reasons) && 'The reason the board gives for the work',
    !t(rule) && 'The part of the declaration or the law that you think covers this',
    !exhibits.length && 'Photos with dates, the agenda and minutes, and the names of anyone who saw it',
  ].filter(Boolean);
  const lines = [
    `Urgent: a request for a court order to pause work by ${hoa}`,
    '',
    'PART 1. FOR THE LAWYER',
    `I need a temporary restraining order${where ? ` in ${where}` : ''}, and then a hearing.${t(next) ? ` The next work is expected ${bare(next)}.` : ''}`,
    ...(t(act) ? [`What is about to happen: ${para(act)}`] : []),
    '',
    'Please tell me today:',
    ...list([
      'Can you take this now, and when could you be in front of a judge?',
      'Would you write the complaint and the legal argument? I have the facts, the evidence list and a draft of what to pause, below.',
      'What would you charge for this step alone, up to the first hearing?',
      'How much money might the judge ask me to put up, and can we ask for less or none?',
      'If we lose, could I have to pay the other side\'s lawyer?',
    ]),
    ...(r ? ['', `Rule I found for ${state}: ${r.rule} (${r.url}). Please check it against the current official text.`] : []),
    ...(r?.adr ? [r.adr] : []),
    ...(t(rule) ? [`What I think covers this: ${para(rule)}`] : []),
    ...(need.length ? ['', 'Still missing, I will send it:', ...list(need)] : []),
    '',
    'PART 2. MY STATEMENT OF FACTS',
    `My home is in ${hoa}${t(home) ? `, at ${bare(home)}` : ''}. I know these things myself unless I say otherwise.`,
    ...(t(facts) ? ['', 'What happened, in order:', para(facts)] : []),
    ...(t(act) ? ['', `What is about to happen: ${para(act)}`] : []),
    ...(t(next) ? [`When: ${para(next)}`] : []),
    ...(t(contractor) ? [`Who is doing the work: ${para(contractor)}`] : []),
    ...(t(harm) ? ['', `Why it cannot be undone: ${para(harm)}`] : []),
    ...(t(wait) ? ['', `What a short wait would cost the association: ${para(wait)}`] : []),
    ...(t(expert) ? ['', `What an expert said: ${para(expert)}`] : []),
    ...(t(asked) ? ['', `What I asked the association to do, and the answer: ${para(asked)}`] : []),
    ...(t(reasons) ? ['', `The reason the association gives: ${para(reasons)}`] : []),
    ...sign(name),
    '',
    'PART 3. TELLING THE OTHER SIDE',
    'Send this to the board, the manager and their lawyer as soon as the lawyer has a day and a courtroom. Judges usually want to know that the other side was told, or why they could not be.',
    '',
    `"On ${LINE} at ${LINE} I will ask the court at ${LINE} for an order pausing ${t(act) ? 'this work' : 'the work'} until a hearing${t(act) ? `: ${bare(act)}` : ''}. You may come and be heard. If you agree in writing to pause until the court has heard both sides, I will not need to ask for the emergency order."`,
    '',
    'How I told them:',
    ...(t(told) ? [para(told)] : [`Date and time: ${LINE}`, `Who, and how (call, email, in person): ${LINE}`, `What they answered: ${LINE}`]),
    ...(t(contact) ? [`Contact for the other side: ${bare(contact)}`] : []),
    ...sign(name),
    '',
    'PART 4. WHAT I ASK THE COURT TO PAUSE',
    `Until the court has held a hearing, ${The.replace(/^The /, 'the ')} and anyone working for it must:`,
    ...list(want),
    'This does not stop work that is needed at once to protect people or property, if a qualified professional says so in writing first and I get a copy.',
    'Pausing is not a finding that anyone did wrong. I am not asking for money in this request.',
    '',
    'PART 5. EVIDENCE LIST',
    ...(exhibits.length ? exhibits.map((x, i) => `Exhibit ${i + 1}: ${x}`) : [`Exhibit 1: ${LINE}`, `Exhibit 2: ${LINE}`]),
    '',
    'PART 6. STATEMENT FOR EACH NEIGHBOR WHO SAW IT',
    'Each person writes their own, in their own words, and only what they saw or heard themselves. Some courts want a notary, so ask the lawyer before anyone signs.',
    '',
    `My name is ${LINE}. I live at ${LINE}.`,
    `On ${LINE} (date and time) I was at ${LINE}.`,
    `I saw or heard: ${LINE}`,
    'I took these photos myself, and they show what I saw: ____ yes  ____ no',
    ...sign(''),
    '',
    ...formPart(state, { act, next, harm, wait, told, name, hoaName, place }),
  ];
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd();
}
