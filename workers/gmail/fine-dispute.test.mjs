import assert from 'node:assert/strict';
import { FINE_RULES, FINE_STATES, fineRule, hasSeparateCondoRule } from './fine-dispute-states.mjs';
import {
  addDays, buildFineDisputeEmail, fineDisputeReference, followUpEmail, hearingReminder, letterText,
  parseFineDisputeBody, parseFineDisputeSubject, parseFineReply,
} from './fine-dispute.mjs';

// 50 州 + DC，每个都有规则；有法可依的五栏都填了，没法可依的有说明。
assert.equal(FINE_STATES.length, 54);
for (const s of FINE_STATES) {
  assert.ok(FINE_RULES[s], s);
  for (const k of ['hoa', 'condo']) {
    const r = fineRule(s, k);
    if (r.none) assert.match(r.note, /no law/, `${s} ${k}`);
    else for (const f of ['law', 'hearing', 'ask', 'who', 'cap', 'worst', 'basis']) assert.ok(r[f], `${s} ${k} ${f}`);
  }
}
assert.equal(hasSeparateCondoRule('Illinois'), true);
assert.equal(hasSeparateCondoRule('Georgia'), false);
assert.equal(hasSeparateCondoRule('Alaska'), false);
assert.match(fineRule('Illinois', 'condo').worst, /9-102\(a\)\(7\)/);
assert.equal(fineRule('Missouri', 'hoa').none, true);
assert.equal(fineRule('Missouri', 'condo').none, undefined);

// 主题：只认首页草稿原始主题；没法可依的州、回复都不算。
const subject = 'HOA fine dispute — Illinois condo [FG-FN-ab12cd34]';
assert.equal(fineDisputeReference(subject), 'ab12cd34');
assert.deepEqual(parseFineDisputeSubject(subject), { state: 'Illinois', kind: 'condo' });
assert.deepEqual(parseFineDisputeSubject('HOA fine dispute — District of Columbia condo [FG-FN-ab12cd34]'), { state: 'District of Columbia', kind: 'condo' });
assert.deepEqual(parseFineDisputeSubject('HOA fine dispute — Texas HOA [FG-FN-ab12cd34]'), { state: 'Texas', kind: 'hoa' });
assert.equal(parseFineDisputeSubject('Re: HOA fine dispute — Illinois condo [FG-FN-ab12cd34]'), null);
assert.equal(parseFineDisputeSubject('HOA fine dispute — Georgia HOA [FG-FN-ab12cd34]'), null);
assert.equal(parseFineDisputeSubject('Your Illinois fine dispute letter [FG-FN-ab12cd34]'), null);

const body = [
  'Hello FretGone,', '',
  'Fines I want to dispute (amount, date, and reason, one per line):',
  '- $100 smoking, 2026-11-02', '- $100 noise', '- $300 no 2026 census card', '',
  'HOA name: Lakeview Towers Condominium Association',
  'Date on the fine notice (if there was one): 2026-12-01',
  'Your name: Sam Rivera',
  "Signing as (owner, or executor of the owner's estate): Executor of the Estate of Maria Rivera",
].join('\n');
const parsed = parseFineDisputeBody(body);
assert.deepEqual(parsed.fines, ['$100 smoking, 2026-11-02', '$100 noise', '$300 no 2026 census card']);
assert.equal(parsed.hoaName, 'Lakeview Towers Condominium Association');
assert.equal(parsed.noticeDate, '2026-12-01');
assert.equal(parsed.name, 'Sam Rivera');
assert.match(parsed.signingAs, /Executor/);

const empty = parseFineDisputeBody('Fines I want to dispute (amount, date, and reason, one per line):\n- \n- \n\nHOA name: \nYour name: ');
assert.deepEqual(empty.fines, []);
assert.equal(empty.hoaName, '');

const now = new Date('2026-12-09T20:00:00Z');
const il = buildFineDisputeEmail('ab12cd34', { state: 'Illinois', kind: 'condo', ...parsed }, now);
assert.match(il.subject, /\[FG-FN-ab12cd34\]$/);
assert.match(il.body, /765 ILCS 605\/18\.4\(l\)/);
assert.match(il.body, /- \$300 no 2026 census card/);
assert.match(il.body, /Lakeview Towers/);
assert.match(il.body, /Executor of the Estate of Maria Rivera/);
assert.match(il.body, /eviction/);
assert.doesNotMatch(il.body, /\[HOA name\]/);

// 有申请窗口的州：按通知日期算截止日；过期也照样叫他今天发。
const oh = buildFineDisputeEmail('x1y2z3w4', { state: 'Ohio', kind: 'hoa', ...parsed }, now);
assert.match(oh.body, /send this by 2026-12-11 \(10 days\)/);
const late = buildFineDisputeEmail('x1y2z3w4', { state: 'Ohio', kind: 'hoa', ...parsed, noticeDate: '2026-11-01' }, now);
assert.match(late.body, /ended on 2026-11-11/);
const blank = buildFineDisputeEmail('x1y2z3w4', { state: 'Florida', kind: 'hoa', ...empty }, now);
assert.match(blank.body, /To the Board of Directors\n\nI dispute the fines on my account\./); // 不填也能发：没有方括号
assert.doesNotMatch(blank.body, /\[[^\]]*\]\n|\[HOA|\[Your/);
assert.match(blank.body, /committee of at least three/);

// 回信解析
const today = '2026-12-09';
assert.deepEqual(parseFineReply('SENT', today), { kind: 'sent', date: today });
assert.deepEqual(parseFineReply('sent 12/8\n\n> quoted', today), { kind: 'sent', date: '2026-12-08' });
assert.deepEqual(parseFineReply('SENT 2026-12-20', today), { kind: 'bad_date', what: 'SENT' });
assert.deepEqual(parseFineReply('Hearing 2026-12-20', today), { kind: 'hearing', date: '2026-12-20' });
assert.deepEqual(parseFineReply('HEARING next week', today), { kind: 'bad_date', what: 'HEARING' });
assert.deepEqual(parseFineReply('Done, they dropped it', today), { kind: 'done' });
assert.equal(parseFineReply('Thanks!', today), null);
assert.equal(addDays('2026-12-09', 30), '2027-01-08');

const c = { state: 'Illinois', kind: 'condo', hoa_name: 'Lakeview', fines: ['$300 census card'], letter_sent_on: '2026-12-09', owner_name: 'Sam Rivera', hearing_on: '2026-12-20' };
const f = followUpEmail('ab12cd34', c);
assert.match(f.body, /On 2026-12-09 I disputed/);
assert.match(f.body, /18\.4\(l\)/);
assert.match(hearingReminder('ab12cd34', c).body, /tomorrow, 2026-12-20/);

// Gmail 纯文本会把长行折开（2026-12-09 生产实测抓到："Executor of the" 被截断）
const wrapped = parseFineDisputeBody([
  'Fines I want to dispute (amount, date, and reason, one per line):',
  '- $300 no 2026 census card, which the board says was due in',
  'January',
  '- $100 noise',
  '',
  'HOA name: FretGone Test Condominium Association of the Greater North Shore',
  'Area',
  'Date on the fine notice (if there was one): 2026-12-05',
  'Your name: Test Owner',
  "Signing as (owner, or executor of the owner's estate): Executor of the",
  'Estate of Test Parent',
  '',
  'On Tue, someone wrote:',
].join('\n'));
assert.deepEqual(wrapped.fines, ['$300 no 2026 census card, which the board says was due in January', '$100 noise']);
assert.equal(wrapped.hoaName, 'FretGone Test Condominium Association of the Greater North Shore Area');
assert.equal(wrapped.noticeDate, '2026-12-05');
assert.equal(wrapped.name, 'Test Owner');
assert.equal(wrapped.signingAs, 'Executor of the Estate of Test Parent');

console.log('fine-dispute tests passed');

// 直接发给董事会的新版主题与信
{
  const m = await import('./fine-dispute.mjs');
  assert.deepEqual(m.parseDirectFineSubject('Dispute of fines — Illinois condo [FG-FN-ab12cd34]'), { state: 'Illinois', kind: 'condo' });
  assert.equal(m.parseDirectFineSubject('Re: Dispute of fines — Illinois condo [FG-FN-ab12cd34]'), null);
  const t = m.letterText({ state: 'Illinois', kind: 'condo', fines: [], hoaName: '', name: '', signingAs: 'owner' });
  assert.deepEqual(m.parseDirectFineLetter(t), { hoaName: '', fines: [] }); // 占位不算
  assert.deepEqual(m.parseDirectFineLetter(m.letterText({ state: 'Illinois', kind: 'condo', fines: ['$100, 2026-11-02, trash cans', '$50, 2026-11-09, parking'], hoaName: 'Lakeview' })), { hoaName: 'Lakeview', fines: ['$100, 2026-11-02, trash cans', '$50, 2026-11-09, parking'] });
  assert.match(m.directSentAck('ab12cd34', '2026-12-10', '2027-01-09').body, /No hearing offered by 2027-01-09/);
  // 选择性执法：别的住户同样情况没被罚时，信里多一句话和一条要求，编号顺延；没填则和以前一字不差
  const plain = m.letterText({ state: 'Illinois', kind: 'condo', fines: ['$100, 2026-11-02, fence'] });
  assert.doesNotMatch(plain, /have not been cited/);
  assert.match(plain, /\n3\. Give me written notice of a hearing/);
  const sel = m.letterText({ state: 'Illinois', kind: 'condo', fines: ['$100, 2026-11-02, fence'], others: 'five other houses on Oak Street have the same fence.' });
  assert.match(m.letterText({ state: 'Illinois', kind: 'condo', others: 'At least two other owners received similar letters' }), /About other homes in the community: At least two other owners received similar letters\./);
  assert.match(sel, /have not been cited: five other houses on Oak Street have the same fence\./);
  assert.match(sel, /\n3\. Tell me in writing whether this rule has been enforced against other owners in the past two years/);
  assert.match(sel, /\n4\. Give me written notice of a hearing/);
  assert.match(sel, /\n6\. List them as disputed/);
  assert.doesNotMatch(sel, /\.\./);
  assert.deepEqual(m.parseDirectFineLetter(sel), { hoaName: '', fines: ['$100, 2026-11-02, fence'] });
  // 只收到违规通知、还没被罚
  const nt = m.letterText({ state: 'Illinois', kind: 'condo', fines: ['2026-11-02, fence color'], noticeOnly: true });
  assert.match(nt, /I dispute these violation notices:/);
  assert.match(nt, /\n4\. Do not impose a fine, late fee or collection while this is open\./);
  assert.doesNotMatch(nt, /payoff statement|I dispute these fines/);
  assert.match(m.letterText({ state: 'Illinois', kind: 'condo', noticeOnly: true }), /I dispute the violation notice I received\./);
  assert.doesNotMatch(nt, /\[|\.\./);
  console.log('fine-dispute direct tests passed');
}

// 跟进信不留占位符
{
  const m = await import('./fine-dispute.mjs');
  const f = m.followUpEmail('ab12cd34', { state: 'Illinois', kind: 'hoa', letter_sent_on: '2026-12-11', fines: [] });
  assert.doesNotMatch(f.body, /\[/);
  assert.match(f.body, /I disputed the fines on my account in writing/);
  {
  const { letterText, followUpEmail } = await import('./fine-dispute.mjs');
  assert.match(letterText({ state: 'California', kind: 'hoa' }), /may not refuse it \(§5915\(b\)\(2\)\)/);
  assert.doesNotMatch(letterText({ state: 'Texas', kind: 'hoa' }), /5915/);
  assert.match(followUpEmail('abc', { state: 'California', kind: 'hoa', letter_sent_on: '2026-12-01' }).body, /meet and confer under Civil Code §5915/);
}
// 1xp25j0：听证过了，当场才知道罚 1000 元。信里不能再要一次听证；说了怎么改的，拿日期和照片换撤销。
{
  const { letterText } = await import('./fine-dispute.mjs');
  const base = { kind: 'hoa', fines: ['$1,000 for dead grass'], hearing: 'done' };
  for (const state of FINE_STATES) for (const kind of ['hoa', 'condo']) assert.doesNotMatch(letterText({ ...base, state, kind }), /I request (a|that|an)\b[^.]*hearing/, state);
  assert.match(letterText({ ...base, state: 'Texas' }), /209\.007, an owner is entitled to a hearing before the board\.\n/);
  const p = letterText({ ...base, state: 'Texas', plan: 'I will reseed the front lawn by April 30.' });
  assert.match(p, /What I will do: reseed the front lawn by April 30\. I will send dated photos[\s\S]*Put the fine on hold while I do this/);
  assert.match(letterText({ ...base, state: 'Texas', open: true }), /what I have to fix, and by what date, for the board to cancel or lower/);
  assert.match(letterText({ ...base, state: 'Texas', hearing: '' }), /I request a hearing before the board/);
}
// 规则字面就许可、听证前先罚（1vorf0r）
{
  const { letterText: l } = await import('./fine-dispute.mjs');
  const x = l({ state: 'Oregon', kind: 'condo', fines: ['$100 for a stone table'], hearing: 'later', ruleText: '"Patio furniture that is well-maintained"' });
  for (const y of ['The rule I have reads: "Patio furniture that is well-maintained"', 'the fine was charged first', 'Which words'.toLowerCase(), 'until the hearing has been held']) if (!x.includes(y)) throw new Error(y);
}
console.log('fine follow-up tests passed');
}
{
  const { letterText: w } = await import('./fine-dispute.mjs');
  assert.match(w({ state: 'California', kind: 'hoa', hearing: 'missed', heardOn: 'July 3' }), /Set a new hearing[\s\S]*The one on July 3 took place without me/);
  const tk = w({ state: 'California', kind: 'hoa', taken: true });
  assert.match(tk, /already taken with my regular payment/);
  assert.doesNotMatch(tk, /pay the disputed amounts under protest/);
  const d = w({ state: 'Florida', kind: 'hoa', hearing: 'done', heardOn: 'last week' });
  assert.match(d, /written decision from my hearing: what was decided/);
  assert.doesNotMatch(d, /written notice of a hearing where I can respond/);
  assert.match(w({ state: 'Florida', kind: 'hoa' }), /written notice of a hearing where I can respond/);
}
// 业主自己的说法写进信里；没有法可引时不写空话；收信程序照样认得出罚款清单
{
  const m = await import('./fine-dispute.mjs');
  const { stanceParts } = await import('./violation-response.mjs');
  const mine = stanceParts({ stance: 'notme' });
  const l = m.letterText({ state: 'Oregon', kind: 'condo', fines: ['$75, June 16, a loveseat'], say: mine.say, asks: mine.asks });
  assert.match(l, /- \$75, June 16, a loveseat\n\nThis was not me or anyone in my home\.\n\nUnder ORS 100\.405/);
  assert.match(l, /3\. How this was connected to my home/);
  assert.deepEqual(m.parseDirectFineLetter(l).fines, ['$75, June 16, a loveseat']);
  assert.doesNotMatch(m.letterText({ state: 'Michigan', kind: 'hoa' }), /undefined|\n\n\n/);
}
// 对方拒绝听证：引原话、要求撤销，不再发一封普通的“请给我听证”（2026-12-21）
{
  const { letterText: r } = await import('./fine-dispute.mjs');
  const t = r({ state: 'Ohio', kind: 'hoa', hearing: 'refused', refusal: '"No hearings for trash."', fines: ['$100, trash bin'] });
  assert.match(t, /You have refused to hold a hearing\. Your words were: "No hearings for trash\."\n/);
  assert.match(t, /Withdraw this\. If you will not, set a hearing/);
  assert.doesNotMatch(t, /notice of a hearing where I can respond/);
  assert.match(r({ state: 'Ohio', kind: 'hoa', hearing: 'refused' }), /I have not been given a hearing\./);
}

{
  const { letterText } = await import('./fine-dispute.mjs');
  const out = letterText({ state: 'North Carolina', kind: 'hoa', fines: ['$50 per day, $6,000 in total, for a visible trash can and weeds'], hearing: 'done' });
  assert.match(out, /only for each day, more than five days after the decision, that the violation occurs/);
  assert.match(out, /show that the violation existed on each day charged/);
  assert.doesNotMatch(letterText({ state: 'North Carolina', kind: 'hoa', fines: ['$100 for trash cans'] }), /each day charged/);
}

// 租客写的（2026-12-23）：不说“我的账户”，不要转售文件，加州的会员程序不给；收信程序照样认得出罚款清单
{
  const { letterText, parseDirectFineLetter } = await import('./fine-dispute.mjs');
  const t = letterText({ state: 'Nevada', kind: 'hoa', renter: true, fines: ['A fine for a dying bush'] });
  assert.match(t, /I rent this home\. I am not its owner\.\n\nI dispute these fines:/);
  assert.match(t, /charged to the owner or to me/);
  assert.doesNotMatch(t, /my account|resale/);
  assert.deepEqual(parseDirectFineLetter(t).fines, ['A fine for a dying bush']);
  assert.doesNotMatch(letterText({ state: 'California', kind: 'hoa', renter: true }), /5915|5658/);
  assert.match(letterText({ state: 'California', kind: 'hoa' }), /5915/);
assert.doesNotMatch(letterText({ state: 'Illinois', kind: 'condo', fines: ['$250 fine'], hearing: 'later' }), /I asked for a hearing/);
}
// “买房时就这样”只说一遍（2026-12-24 邮件实测）：他复述的整句去掉，带别的事实的照留。
{
  const { unretold } = await import('./violation-response.mjs');
  const cut = (side, bought = '2021') => unretold({ stance: 'before', bought, side }).side;
  assert.equal(cut('The fence was there when I bought the house in 2021.'), '');
  assert.equal(cut('When we moved in, it was already like this. I did not build it.'), '');
  assert.equal(cut('The fence was there when I bought the house in 2021. My neighbor has the same one.'), 'My neighbor has the same one.');
  assert.match(cut('The fence was there when I bought the house in 2019.'), /2019/);
  assert.match(cut('The fence was there when I bought the house in 2021.', ''), /2021/);
  assert.match(cut('The fence was there when I bought the house and the seller had a permit.'), /permit/);
  assert.match(unretold({ stance: 'notme', side: 'It was there when I bought the house.' }).side, /there when/);
  assert.equal(unretold({ stance: 'before', bought: 'March 2021', since: '2021' }).since, '');
  assert.equal(unretold({ stance: 'before', bought: '2021', since: '2015' }).since, '2015');
}
