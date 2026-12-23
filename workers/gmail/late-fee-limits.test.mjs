import assert from 'node:assert/strict';
import { KIND_STATES, accountLawLines, collectorLetter, followUpEmail, handleAccountDisputeMail, letterText, parseDirectAccountSubject, tidyDetails } from './account-dispute.mjs';
import { LATE_FEE_STATES, lateFeeAsk, lateFeeRule } from './late-fee-limits.mjs';
import { JURISDICTIONS, SWEEPS } from './law-sweeps.mjs';

const base = { hoaName: '', home: '', name: '', details: '', today: '2026-12-23' };
const LATER = '2027-01-01';

// 每条规则都有条号、来源、信里一句、要对方做的事、页面要点；没规则的辖区信里不引滞纳金法条、不要求退超出部分
for (const s of JURISDICTIONS) for (const kind of ['hoa', 'condo']) {
  const r = lateFeeRule(s, kind);
  const l = letterText({ ...base, state: s, kind, problems: ['fees'], today: LATER });
  assert.doesNotMatch(l, /undefined|\.\.|\[/, `${s} ${kind}`);
  if (!r) {
    assert.doesNotMatch(l, /Take off or refund/, `${s} ${kind}`);
    continue;
  }
  assert.match(r.url, /^https:\/\//);
  assert.ok(r.letter.startsWith('Under ') && r.fact.endsWith('.'), s);
  assert.match(lateFeeAsk(s, kind, LATER), /refund/, s);
  assert.ok(l.includes(r.letter), `${s} ${kind}`);
  assert.ok(accountLawLines(s, kind).includes(r.fact), `${s} ${kind}`);
}
for (const s of ['Illinois', 'Massachusetts', 'Texas', 'New York', 'American Samoa']) assert.ok(!LATE_FEE_STATES.includes(s), s);
// 只读到公寓法的州，独栋小区不引
assert.equal(lateFeeRule('Alabama', 'hoa'), null);
assert.match(lateFeeRule('Alabama', 'condo').cite, /35-8A-315/);
assert.equal(lateFeeRule('Ohio', 'condo'), null);
assert.ok(['Florida', 'Arizona', 'New Jersey', 'Ohio'].every((s) => KIND_STATES.includes(s)) && !KIND_STATES.includes('California'));
// 扫查记录和规则表一致
const sweep = SWEEPS.find((s) => s.topic.startsWith('会费逾期的滞纳金'));
for (const s of JURISDICTIONS) assert.equal(Boolean(sweep.where[s].has), LATE_FEE_STATES.includes(s) || s === 'Texas', s);

// 起因那个帖子：佛州连加 10%、20%、10%
const fl = letterText({ ...base, state: 'Florida', kind: 'hoa', problems: ['fees'], details: 'Late fees of 10%, 20% and 10% were added' });
assert.match(fl, /3\. Under Fla\. Stat\. §720\.3085\(3\)\(a\), a late fee is allowed only if the declaration or bylaws provide for it, and it may not be more than \$25 or 5 percent/);
assert.match(letterText({ ...base, state: 'Florida', kind: 'condo', problems: ['fees'] }), /§718\.116\(3\), a late fee/);

// 没勾滞纳金、经过里也没提到：不写；提到就写；不认属于协会、只要回自己的钱：不写
const ask = /Take off or refund|take off or refund/;
assert.doesNotMatch(letterText({ ...base, state: 'California', kind: 'hoa', problems: ['plan'] }), ask);
assert.match(letterText({ ...base, state: 'California', kind: 'hoa', problems: ['missing'], details: 'They added a late charge of $40' }), ask);
assert.doesNotMatch(letterText({ ...base, state: 'California', kind: 'hoa', problems: ['fees', 'notmember'] }), ask);
assert.doesNotMatch(letterText({ ...base, state: 'California', kind: 'hoa', problems: ['owed'], details: 'no interest paid' }), ask);

// 明尼苏达 2027-01-01 才生效：之前的信不引，页面写明日期
assert.doesNotMatch(letterText({ ...base, state: 'Minnesota', kind: 'hoa', problems: ['fees'] }), /515B/);
assert.match(letterText({ ...base, state: 'Minnesota', kind: 'hoa', problems: ['fees'], today: LATER }), /515B\.3-102/);
assert.match(accountLawLines('Minnesota')[0], /^From January 1, 2027/);

// 催收信和跟进信
assert.match(collectorLetter({ ...base, state: 'Georgia', kind: 'hoa', problems: ['collection', 'fees'] }), /what I asked the association: Under O\.C\.G\.A\. §44-3-232\(b\)/);
assert.doesNotMatch(collectorLetter({ ...base, state: 'Georgia', kind: 'hoa', problems: ['collection'] }), /44-3-232/);
const c = { state: 'Utah', kind: 'condo', letter_sent_on: '2026-12-01' };
assert.match(followUpEmail('ab12cd34', { ...c, problems: ['fees'] }).body, /§57-8-8\.1/);
assert.doesNotMatch(followUpEmail('ab12cd34', { ...c, problems: ['plan'] }).body, /§57-8-8\.1/);

// 抄送给我们的信里认得出是滞纳金的事（正文按 76 字符折行也认得）
{
  let saved;
  const db = (strings, ...v) => {
    if (!strings.join('').includes('account_dispute_case')) return Promise.resolve([]);
    saved = v.find(Array.isArray);
    return Promise.resolve([{ reference: v[0] }]);
  };
  db.array = (x) => x;
  assert.ok(parseDirectAccountSubject('Account dispute — Ohio condo [FG-AC-ab12cd34]'));
  await handleAccountDisputeMail({ ref: 'ab12cd34', subject: 'Account dispute — Florida HOA [FG-AC-ab12cd34]', body: fl.replace('late fees and interest described', 'late fees\nand interest described'), sender: 'owner@example.com' }, { db, sendPlain: async () => {}, replyText: (b) => b, mailbox: 'contact@fretgone.com' });
  assert.deepEqual(saved, ['fees']);
}

// 经过段落：双句号、句尾、第三人称
const same = (x, name) => assert.equal(tidyDetails(x, name), x);
assert.equal(tidyDetails('I was charged $50 in March and $75 in April..'), 'I was charged $50 in March and $75 in April.');
assert.equal(tidyDetails('Paid at Oak Inc. . Then nothing'), 'Paid at Oak Inc. Then nothing.');
same('I paid... then nothing.');
assert.equal(tidyDetails('The homeowner was charged 10% in February and 20% in March. The HOA charged the owner $75.'), 'I was charged 10% in February and 20% in March. The HOA charged me $75.');
assert.equal(tidyDetails('Kevin Alvarez paid their dues on August 1.', 'Kevin Alvarez'), 'I paid my dues on August 1.');
assert.equal(tidyDetails("The owner's payment was late by two days."), 'My payment was late by two days.');
// 拿不准的一字不动
same('The previous owner owed $300 and the owner was billed for it.');
same('The homeowner paid, but they lost the check.');
same('The owner of unit 5 broke the gate.');
same('The owner refuses to pay a second time.');
same('My father, the owner, was charged $50.');
assert.equal(tidyDetails(''), '');
console.log('late fee limits tests passed');
