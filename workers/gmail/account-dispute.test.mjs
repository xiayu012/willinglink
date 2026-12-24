import assert from 'node:assert/strict';
import {
  ACCOUNT_STATES, PROBLEMS, accountDisputeReference, accountLaw, accountLawLines, buildAccountDisputeEmail, followUpEmail,
  letterText, parseAccountDisputeBody, parseAccountDisputeSubject, parseAccountReply,
} from './account-dispute.mjs';

assert.equal(ACCOUNT_STATES.length, 56);
for (const s of ACCOUNT_STATES) assert.ok(accountLaw(s), s);
assert.equal(accountLaw('Narnia'), null);
assert.match(accountLaw('Florida', 'condo').order, /718\.116\(3\)/);
assert.match(accountLaw('Florida', 'hoa').order, /720\.3085\(3\)\(b\)/);
assert.equal(accountLawLines('Ohio').length, 1); // 只有滞纳金那一条
assert.equal(accountLawLines('Ohio', 'condo').length, 0);
assert.equal(accountLawLines("Texas").length, 3);
assert.match(accountLawLines("Florida", "condo")[0], /718\.116/);

const subject = 'HOA account dispute — Tennessee HOA [FG-AC-ab12cd34]';
assert.equal(accountDisputeReference(subject), 'ab12cd34');
assert.deepEqual(parseAccountDisputeSubject(subject), { state: 'Tennessee', kind: 'hoa' });
assert.deepEqual(parseAccountDisputeSubject('HOA account dispute — Florida condo [FG-AC-ab12cd34]'), { state: 'Florida', kind: 'condo' });
assert.equal(parseAccountDisputeSubject('Re: HOA account dispute — Tennessee HOA [FG-AC-ab12cd34]'), null);

const body = [
  'Hello FretGone,', '',
  'What is wrong:',
  `- ${PROBLEMS.misapplied}`,
  `- ${PROBLEMS.fees}`,
  '',
  'Details (amounts and dates): I paid the $2,400 roof assessment on 11/1. It was',
  'credited to monthly dues and I was charged $50 late fees in November and December.',
  'HOA name: Briarwood HOA',
  'Your name: Jordan Lee',
  'Your home (address or unit): 22 Briarwood Ct',
].join('\n');
const p = parseAccountDisputeBody(body);
assert.deepEqual(p.problems, ['misapplied', 'fees']);
assert.match(p.details, /credited to monthly dues and I was charged \$50 late fees in November and December\.$/);
assert.equal(p.hoaName, 'Briarwood HOA');
assert.equal(p.home, '22 Briarwood Ct');

const tn = letterText({ state: 'Tennessee', kind: 'hoa', ...p });
assert.match(tn, /1\. Send me an itemized statement/);
assert.match(tn, /2\. Correct how my payment was applied/);
assert.match(tn, /3\. Reverse the late fees/);
assert.doesNotMatch(tn, /Civil Code|Property Code/);
assert.doesNotMatch(tn, /damage/);

// 新收的费用：要授权依据、通过日期、算法和通知；不引法条
{
  const nf = letterText({ state: 'Washington', kind: 'hoa', problems: ['newfee'], hoaName: '', name: '', home: '', details: '' });
  assert.match(nf, /authorizes this fee, the date the board adopted it, how the amount was calculated/);
  assert.match(nf, /Please do not collect it until then\./);
  assert.doesNotMatch(nf, /Property Code|Civil Code|\[|\.\./);
}

const ca = letterText({ state: 'California', kind: 'hoa', ...p, problems: ['misapplied', 'chargeback', 'plan'] });
assert.match(ca, /§5655\(a\)/);
assert.match(ca, /§5855/);
assert.match(ca, /§5855\(g\)/);
assert.match(ca, /§5910/);
assert.match(ca, /§5725\(a\)/);
assert.match(ca, /common area or part of my separate unit/);
assert.match(ca, /§5665/);
assert.match(ca, /all other amounts levied under protest[\s\S]*§5658\(a\)/);
/* §5658 原文只有附异议交款和小额法庭，没有“书面异议、董事会须书面答复”。 */
assert.doesNotMatch(ca, /dispute this debt in writing/);
const tx = letterText({ state: 'Texas', kind: 'hoa', ...p, problems: ['plan'] });
assert.match(tx, /at least three months/);
assert.match(tx, /§209\.0064/);
// 什么都没选也能出一封信
assert.match(letterText({ state: 'Ohio', kind: 'hoa', problems: [], details: '', hoaName: '', name: '', home: '' }), /^To the Board of Directors and the manager\n\nI am writing about my account\.\n\nPlease:/); // 不填也能发

const mail = buildAccountDisputeEmail('ab12cd34', { state: 'Tennessee', kind: 'hoa', ...p });
assert.match(mail.subject, /\[FG-AC-ab12cd34\]$/);
assert.match(mail.body, /Keep paying the amounts you do not dispute/);

const today = '2026-12-10';
assert.deepEqual(parseAccountReply('SENT', today), { kind: 'sent', date: today });
assert.deepEqual(parseAccountReply('sent 12/9', today), { kind: 'sent', date: '2026-12-09' });
assert.deepEqual(parseAccountReply('SENT 2027-01-01', today), { kind: 'bad_date' });
assert.deepEqual(parseAccountReply('Fixed, thanks', today), { kind: 'done' });
assert.equal(parseAccountReply('hello', today), null);

const f = followUpEmail('ab12cd34', { state: 'Texas', kind: 'hoa', hoa_name: 'Briarwood HOA', home: '22 Briarwood Ct', owner_name: 'Jordan Lee', letter_sent_on: '2026-12-10' });
assert.match(f.body, /On 2026-12-10 I disputed charges on my account for 22 Briarwood Ct/);
assert.match(f.body, /45 days/);

// 2026-12-10 重读案例后：赔偿扣款先保全证据；有催收方时给催收方单独一封核实请求
{
  const { buildAccountDisputeEmail: build, collectorLetter: coll, letterText: lt, PROBLEMS: P } = await import('./account-dispute.mjs');
  assert.equal(P.collection, 'My account was sent to a collection agency or lawyer');
  const cb = lt({ state: 'Illinois', kind: 'condo', problems: ['chargeback'], hoaName: 'Lake Towers', home: 'Unit 9', name: 'Kim' });
  assert.match(cb, /Keep all evidence: camera recordings, gate or access logs/);
  const tx = { state: 'Texas', kind: 'hoa', problems: ['collection', 'plan'], hoaName: 'Oak HOA', home: '5 Elm', name: 'Lee', details: '$300 dues became $7,000' };
  const cl = coll(tx);
  assert.match(cl, /request verification under 15 U\.S\.C\. §1692g\(b\)/);
  assert.match(cl, /§209\.0064.*If that notice was not sent, I do not owe your fees\./s);
  const mail = build('ab12cd34', tx).body;
  assert.match(mail, /send this second letter to them too, within 30 days of their first notice/);
  assert.doesNotMatch(build('ab12cd34', { ...tx, problems: ['plan'] }).body, /second letter/);
  assert.match(build('ab12cd34', { ...tx, problems: ['chargeback'] }).body, /take your own photos and measurements/);
}

// 读帖 ux6m5l：协会要楼上付楼下屋里的修理费
{
  const { letterText: lt, handleAccountDisputeMail: handle, followUpEmail: later } = await import('./account-dispute.mjs');
  const p = { state: 'California', kind: 'condo', problems: ['chargeback', 'otherunit'], details: 'My water heater leaked and the HOA says it will bill me for repairs in the unit below.', hoaName: 'Lake Towers' };
  const t = lt(p);
  assert.match(t, /^1\. Show me the provision .* inside another owner's unit\./m);
  assert.match(t, /who that provision says pays for it/);
  assert.match(t, /tell me when my insurance company can inspect/);
  assert.match(t, /^5\. If any part of the charge is for common area, list that part separately\. Under Civil Code §5855/m);
  assert.doesNotMatch(t, /itemized statement|my household caused|camera recordings/);
  assert.match(lt({ ...p, problems: ['otherunit', 'fees'] }), /itemized statement/);
  assert.match(lt({ ...p, problems: ['chargeback'] }), /itemized statement/);
  assert.doesNotMatch(lt({ ...p, state: 'Ohio' }), /§/);
  let saved;
  const db = (strings, ...v) => { if (strings.join('').includes('account_dispute_case')) { saved = v; return Promise.resolve([{ reference: v[0] }]); } return Promise.resolve([]); };
  db.array = (x) => x;
  await handle({ ref: 'ab12cd34', subject: 'Account dispute — California condo [FG-AC-ab12cd34]', body: t, sender: 'owner@example.com' }, { db, sendPlain: async () => {}, replyText: (b) => b, mailbox: 'contact@fretgone.com' });
  assert.ok(saved.some((v) => Array.isArray(v) && v.includes('otherunit')));
  const f2 = later('ab12cd34', { state: 'California', kind: 'condo', problems: ['otherunit'], letter_sent_on: '2026-12-23' }).body;
  assert.match(f2, /asked which provision lets the association charge me/);
  assert.doesNotMatch(f2, /itemized statement/);
}

console.log('account-dispute tests passed');

// 直接发给董事会和物业的新版：收到抄送即记成已寄出，只回业主一句
{
  const m = await import('./account-dispute.mjs');
  assert.deepEqual(m.parseDirectAccountSubject('Account dispute — Tennessee HOA [FG-AC-ab12cd34]'), { state: 'Tennessee', kind: 'hoa' });
  assert.equal(m.parseDirectAccountSubject('Re: Account dispute — Tennessee HOA [FG-AC-ab12cd34]'), null);
  const rows = [], out = [];
  const db = (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('insert into fretgone.funnel_event')) return Promise.resolve([]);
    if (q.startsWith('insert into fretgone.account_dispute_case')) { rows.push({ ref: v[0], hoa: v[4], stage: 'waiting' }); return Promise.resolve([{ reference: v[0] }]); }
    throw new Error(q);
  };
  db.array = (x) => x;
  const letter = m.letterText({ state: 'Tennessee', kind: 'hoa', problems: ['misapplied'], hoaName: 'Oak Ridge HOA', home: '', details: '', name: '' });
  await m.handleAccountDisputeMail({ ref: 'ab12cd34', subject: 'Account dispute — Tennessee HOA [FG-AC-ab12cd34]', body: letter, sender: 'owner@example.com' }, { db, sendPlain: async (to, mail) => out.push({ to, ...mail }), replyText: (b) => b, mailbox: 'contact@fretgone.com' });
  assert.equal(rows[0].hoa, 'Oak Ridge HOA');
  assert.deepEqual(out.map(x => x.to), ['owner@example.com']);
  assert.match(out[0].body, /We see your letter went out on/);
  console.log('account-dispute direct tests passed');
}

// 跟进信不留占位符
{
  const m = await import('./account-dispute.mjs');
  const f = m.followUpEmail('ab12cd34', { state: 'Texas', kind: 'hoa', letter_sent_on: '2026-12-11' });
  assert.doesNotMatch(f.body, /\[/);
  console.log('account follow-up tests passed');
}

// 2026-12-12 新泽西 1yh5ybf：收到法院文书
{
  const m = await import('./account-dispute.mjs');
  assert.match(m.courtWarning('New Jersey').join(' '), /35 days/);
  assert.match(m.courtWarning('Ohio').join(' '), /summons says how many days/);
  const p = { state: 'New Jersey', kind: 'hoa', problems: ['lawsuit'], hoaName: '', home: '', details: '', name: '' };
  assert.match(m.letterText(p), /release any lien or lis pendens/);
  assert.match(m.collectorLetter(p), /not my answer to the court/);
  assert.match(m.buildAccountDisputeEmail('ab12cd34', p).body, /IMPORTANT, do this first:\n- Court papers have their own deadline/);
  {
  const { followUpEmail, letterText, PROBLEMS } = await import('./account-dispute.mjs');
  assert.ok(PROBLEMS.nopay);
  assert.match(letterText({ state: 'Ohio', problems: ['nopay'] }), /ready to pay what I owe/);
  const c = { state: 'Ohio', letter_sent_on: '2026-12-18', problems: ['nopay'] };
  assert.match(followUpEmail('abc123', c).body, /To my mortgage servicer[\s\S]*no written answer/);
  assert.doesNotMatch(followUpEmail('abc123', { ...c, problems: ['fees'] }).body, /mortgage servicer/);
}
{
  const { followUpEmail } = await import('./account-dispute.mjs');
  const c = { state: 'California', letter_sent_on: '2026-12-01', problems: [] };
  assert.match(followUpEmail('abc123', c).body, /under protest[\s\S]*§5658/);
  assert.doesNotMatch(followUpEmail('abc123', { ...c, state: 'Texas' }).body, /5658/);
}
{
  const { letterText } = await import('./account-dispute.mjs');
  const l = letterText({ state: 'South Carolina', problems: ['closing'] });
  assert.match(l, /hold the disputed amount in escrow/);
  assert.match(l, /within 3 business days, because the closing/);
  assert.doesNotMatch(letterText({ state: 'Ohio', problems: ['fees'] }), /closing/);
}
// 过户公司那一页：扣多少、不付给协会、剩下的归卖家，谁都不认账；不填也没有 undefined。
{
  const { escrowNote } = await import('./account-dispute.mjs');
  const n = escrowNote({ details: 'A $4,000 hold for a balcony door appeared two days ago', home: 'Unit 7', hoaName: 'Palm Condo', name: 'Lee Poe' });
  assert.match(n, /seller of Unit 7[\s\S]*two days ago\.\n[\s\S]*recorded lien[\s\S]*not paid to Palm Condo at closing[\s\S]*comes back to me[\s\S]*does not mean that I owe[\s\S]*Lee Poe$/);
  assert.doesNotMatch(n, /fretgone|§/i);
  assert.doesNotMatch(escrowNote(), /undefined|What happened|\n\n\n/);
}
console.log('account-dispute court papers tests passed');
}
{
  const { letterText: l } = await import('./account-dispute.mjs');
  assert.match(l({ state: 'Ohio', problems: ['unbilled', 'fees'] }), /Where none was sent, please remove the late fees[\s\S]*installments/);
  assert.doesNotMatch(l({ state: 'Ohio', problems: ['unbilled', 'fees'] }), /Reverse any late fees/);
  assert.match(l({ state: 'Ohio', problems: ['prior'] }), /stop applying my payments to them[\s\S]*gave for my purchase/);
}
// 钱付了、对方说没收到：请对方去查，没收到的本金照付，只免由此来的费用
{
  const { letterText: l } = await import('./account-dispute.mjs');
  const x = l({ state: 'Ohio', problems: ['missing'], details: 'I mailed $85 in October 2023' });
  assert.match(x, /Look for my payment in your records, with the payment company, and with the former manager/);
  assert.match(x, /If it never arrived, tell me the amount without any added fees/);
}
{
  const l = letterText({ state: 'Ohio', problems: ['owed'] });
  assert.match(l, /Return the money of mine[\s\S]*small claims court/);
  assert.doesNotMatch(l, /Reverse any late fees/);
}
{
  const l = letterText({ state: 'Florida', problems: ['notmember'] });
  assert.match(l, /recording date and number/);
  assert.doesNotMatch(l, /itemized statement|Reverse any late fees/);
}
{
  // 2026-12-21 起诉或止赎时加该州法律要求协会先满足的条件（原句读过）；没读到原句的州什么都不加。
  const { letterText: l2, foreclosureConditions } = await import('./account-dispute.mjs');
  const ga = l2({ state: 'Georgia', kind: 'hoa', problems: ['lawsuit'] });
  assert.match(ga, /If the association is seeking to foreclose on its lien: /);
  assert.match(foreclosureConditions('Georgia', 'hoa', '2026-12-24'), /at least \$2,000\.00\. From January 1, 2027[\s\S]*lesser of \$4,000\.00 or 12 months of regular assessments, and not less than \$2,000\.00/);
  assert.match(foreclosureConditions('Georgia', 'hoa', '2027-01-01'), /as amended by Senate Bill 406[\s\S]*lesser of \$4,000\.00/);
  assert.doesNotMatch(foreclosureConditions('Georgia', 'hoa', '2027-01-01'), /From January 1, 2027/);
  assert.doesNotMatch(foreclosureConditions('Georgia', 'condo', '2027-01-01'), /4,000|406/);
  assert.match(foreclosureConditions('Arizona', 'condo'), /§33-1256\(A\)[\s\S]*one year or in the amount of \$1,200/);
  assert.match(foreclosureConditions('Arizona', 'hoa'), /§33-1807\(A\)[\s\S]*eighteen months or in the amount of \$10,000/);
  assert.equal(foreclosureConditions('Ohio'), '');
  assert.doesNotMatch(l2({ state: 'Georgia', kind: 'hoa', problems: ['fees'] }), /foreclose on its lien/);
  assert.doesNotMatch(l2({ state: 'Ohio', kind: 'hoa', problems: ['lawsuit'] }), /foreclose on its lien/);
  assert.match(l2({ state: 'Ohio', kind: 'hoa', problems: ['lawsuit'] }), /No further collection steps/);
}

{
  const { letterText } = await import('./account-dispute.mjs');
  const out = letterText({ state: 'Illinois', problems: ['fees'], details: 'The assessment went up in 2022. We never received a notice of the increase.' });
  assert.match(out, /Show me how and on what date the notice of the new amount/);
  assert.doesNotMatch(letterText({ state: 'Illinois', problems: ['fees'], details: 'I paid two days late once.' }), /Show me how and on what date/);
}

// 2026-12-23 读帖 q6am6h：房子已卖，自动扣款又交了一笔会费
{
  const { letterText: l, newOwnersNote, followUpEmail, PROBLEMS: P } = await import('./account-dispute.mjs');
  assert.ok(P.sold);
  // 网站 AI 当时连“正要过户”“交不进钱”一起勾上：信里不能写暂扣、不能写我准备付清欠款
  const p = { state: 'California', kind: 'hoa', problems: ['closing', 'misapplied', 'nopay', 'sold'], details: 'Our bank autopay paid $150 in dues after the closing', soldOn: 'May 20, 2026', amount: '$150', home: '12 Oak Lane', hoaName: 'Oak HOA', name: 'Lee Poe' };
  const x = l(p);
  assert.match(x, /I sold 12 Oak Lane\. The sale closed on May 20, 2026\. After the sale, \$150 in dues still came out/);
  assert.match(x, /Return that payment[\s\S]*credited it to the new owners[\s\S]*attached page of my closing papers[\s\S]*small claims court/);
  assert.doesNotMatch(x, /escrow|ready to pay|sale is closing|itemized|no lien|§/i);
  // 没填也通顺，不留空格子
  for (const t of [l({ state: 'Ohio', problems: ['sold'] }), newOwnersNote({}), newOwnersNote(p), x]) assert.doesNotMatch(t, /undefined|\[|\.\.| {2}|FretGone|—/);
  assert.match(newOwnersNote(p), /paid \$150 of dues[\s\S]*nobody pays twice[\s\S]*Lee Poe$/);
  // 还有滞纳金之类别的问题：走原来那封，另加一条
  assert.match(l({ state: 'Ohio', problems: ['fees', 'sold'] }), /itemized statement[\s\S]*I have sold this home\./);
  const f = followUpEmail('ab12cd34', { problems: ['sold'], letter_sent_on: '2026-12-23', state: 'Ohio', kind: 'hoa', home: '12 Oak Lane' }).body;
  assert.match(f, /after I sold 12 Oak Lane[\s\S]*within 10 days/);
  assert.doesNotMatch(f, /undefined|itemized statement|no lien/i);
  // 收信程序从信里认得出是这一类
  assert.match(x, /credited (it )?to the new owners/i);
  {
  const { letterText: d } = await import('./account-dispute.mjs');
  const l = d({ kind: 'hoa', problems: ['delay'], state: 'Ohio', details: 'The garage panels were $800 in June. The association said it would do the work, then handed it back in October at $1,100 plus $400 for paint.' });
  assert.match(l, /cover only the difference/);
  assert.doesNotMatch(l, /last 24 months/);
  if (process.argv.includes('--print')) console.log('#####', l);
}
console.log('sold-home refund tests passed');
}

// 2026-12-23 读帖 xd2zfo：已经谈好年底前付另一半，司库上门要现在付清
{
  const { planBroken } = await import('./account-dispute.mjs');
  assert.ok(planBroken('I paid half of the $2200 and was told to have the other half paid by the end of the year. Yesterday the treasurer came to my door demanding that I pay the other half.'));
  for (const x of ['I want a payment plan for my dues.', 'They demanded $900 in full.', 'We agreed on a payment plan and it is going well.']) assert.ok(!planBroken(x), x);
}

// 有人来送传票、法院还查不到案子（2026-12-23，科罗拉多）：提醒收下文书，不当成假的
{
  const { summonsWarning } = await import('./account-dispute.mjs');
  assert.match(summonsWarning('Colorado', 'An investigator left a note about serving a civil summons, but the court shows no case.'), /Rule 303\(a\)[\s\S]*Take the papers/);
  assert.doesNotMatch(summonsWarning('Ohio', 'A process server came twice.'), /Colorado|14 days/);
  for (const x of ['I left a complaint with the manager.', 'She serves on the board.', '']) assert.equal(summonsWarning('Colorado', x), null, x);
}

// 读帖 1xoudux：案子在法院时，不让对方三十天后才回信。
{
  const { letterText: t } = await import('./account-dispute.mjs');
  const x = t({ state: 'Texas', kind: 'hoa', problems: ['lawsuit', 'plan'], details: 'I will pay before the court date.' });
  if (!/within 5 business days, and before my court date/.test(x) || /within 30 days\.$/m.test(x)) throw new Error('lawsuit reply date');
}

// “不是我干的”也要问协会自己的保单有没有报案（读帖 16ewldr）。
{
  const { blamedAsks } = await import('./damage-charge.mjs');
  assert.ok(blamedAsks({ due: 'January 7' }).some((x) => /association's own insurer/.test(x)));
}
