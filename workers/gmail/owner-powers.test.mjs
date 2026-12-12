import assert from 'node:assert/strict';
import { FIELD_LABELS, POWERS, POWER_IDS, POWER_STATES, askLine, bindingDraft, bindingSubject, citedStates, powerFor, powerLetterDraft, powerLetterSubject } from './owner-powers.mjs';
import { parseSpecialMeetingBody, parseSpecialMeetingSubject } from './special-meeting.mjs';
import { bindingReference, buildBindingPacket, handleBindingMail, parseBindingBody, parseBindingSubject } from './binding-order.mjs';

// 七个功能，名字直接说要干成的事（不叫 petition）。
assert.deepEqual(POWER_IDS, ['reverse-rule', 'hold-meeting', 'hold-election', 'reject-budget', 'hoa-audit', 'remove-board', 'binding-order']);
for (const id of POWER_IDS) {
  const p = POWERS[id];
  assert.doesNotMatch(p.title, /petition/i, id);
  // 核对过的州：五项都有、都带条文号、州名在州列表里。
  for (const [state, rule] of Object.entries(p.states)) {
    assert.ok(POWER_STATES.includes(state), `${id} ${state}`);
    assert.ok(rule.cite, `${id} ${state} cite`);
    for (const k of Object.keys(FIELD_LABELS)) assert.ok(rule.mechanism[k]?.length > 10, `${id} ${state} ${k}`);
    for (const a of rule.asks || []) assert.ok(askLine(a).length <= 300, `${id} ${state} ${a.id}`);
  }
  // 其它州不编条文号。
  const other = powerFor(id, 'Ohio');
  assert.equal(other.cited, false);
  assert.equal(other.mechanism, null);
  assert.doesNotMatch(JSON.stringify(other), /§|RCW|NRS|A\.R\.S|Public Act/);
  assert.ok(other.intro.length > 20);
}
assert.deepEqual(citedStates('reject-budget'), ['Washington', 'Colorado', 'Utah']);
assert.deepEqual(citedStates('binding-order'), ['Arizona', 'Nevada']);
assert.equal(powerFor('nope', 'Ohio'), null);
assert.equal(powerFor('hold-meeting', ''), null);

// 核对过的关键数字（防止以后被改错）。
assert.match(powerFor('reverse-rule', 'California').mechanism.trigger, /5%.*30 days/);
assert.match(powerFor('reverse-rule', 'California').mechanism.deadline, /35 to 90 days/);
assert.match(powerFor('hold-meeting', 'North Carolina').mechanism.trigger, /15 months/);
assert.match(powerFor('hold-election', 'Texas').mechanism.consequence, /four months/);
assert.match(powerFor('hold-election', 'California').mechanism.consequence, /\$500/);
assert.match(powerFor('reject-budget', 'Washington').mechanism.deadline, /14 to 50 days/);
assert.match(powerFor('reject-budget', 'Utah').mechanism.enforcement, /51%/);
assert.match(powerFor('hoa-audit', 'Connecticut').mechanism.trigger, /20%/);
assert.match(powerFor('binding-order', 'Arizona').mechanism.consequence, /\$500 per issue/);
// 内华达条文写的是每项不超过 $1,000（ChatGPT 说 $5,000），浮层不写金额。
assert.doesNotMatch(JSON.stringify(POWERS['binding-order'].states.Nevada), /\$/);

// 联名信：主题和正文照旧能被联名信收信程序读懂。
const subject = powerLetterSubject('North Carolina', 'ab12cd34');
assert.deepEqual(parseSpecialMeetingSubject(subject), { state: 'North Carolina', kind: 'hoa', mode: 'letter' });
const ca = powerFor('reverse-rule', 'California');
const letter = parseSpecialMeetingBody(powerLetterDraft({ community: 'Maple Court', items: ca.asks.map(askLine), extra: 'No parking on the street\n overnight (notice sent Dec 1)', name: 'Ana Ruiz', home: 'Unit 4B' }));
assert.equal(letter.community, 'Maple Court');
assert.equal(letter.items.length, 3);
assert.equal(letter.items[0], 'Hold a member vote on reversing the rule change described below (Civil Code §4365): No parking on the street overnight (notice sent Dec 1)');
assert.equal(letter.name, 'Ana Ruiz');
assert.equal(letter.home, 'Unit 4B');
// 规则写得太长也不会让第一项超过 300 字被丢掉。
assert.equal(parseSpecialMeetingBody(powerLetterDraft({ items: ['x'], extra: 'y'.repeat(500) })).items[0].length, 300);
// 没填的标签留空。
assert.equal(parseSpecialMeetingBody(powerLetterDraft({ items: ['x'] })).community, '');
for (const id of POWER_IDS.filter(x => POWERS[x].mode === 'letter')) {
  for (const state of [...citedStates(id), 'Ohio']) {
    const items = powerFor(id, state).asks.map(askLine);
    assert.equal(parseSpecialMeetingBody(powerLetterDraft({ items })).items.length, items.length, `${id} ${state}`);
  }
}

// Binding order：主题只认首页草稿的原始主题。
const bs = bindingSubject('Arizona', 'zz9yy8xx');
assert.equal(bindingReference(bs), 'zz9yy8xx');
assert.deepEqual(parseBindingSubject(bs), { state: 'Arizona' });
assert.deepEqual(parseBindingSubject('Binding order — nevada [FG-BO-zz9yy8xx]'), { state: 'Nevada' });
assert.equal(parseBindingSubject(`Re: ${bs}`), null);
assert.equal(parseBindingSubject('Binding order — Narnia [FG-BO-zz9yy8xx]'), null);
assert.equal(parseBindingSubject('Your binding order packet: Maple [FG-BO-zz9yy8xx]'), null);

// 正文：多行事项拆成一项一行。
const body = bindingDraft({ hoa: 'Desert Palms HOA', issues: '1. Fined me without a hearing (CC&R 7.2)\n- Refused to show the budget\n\n', fix: 'Reverse the fine and send the budget', discovered: 'March 2026', tried: 'Two emails', name: 'Lee Park', home: '12 Palm Way' });
const parsed = parseBindingBody(body);
assert.equal(parsed.hoaName, 'Desert Palms HOA');
assert.deepEqual(parsed.issues, ['Fined me without a hearing (CC&R 7.2)', 'Refused to show the budget']);
assert.equal(parsed.fix, 'Reverse the fine and send the budget');
assert.equal(parsed.discovered, 'March 2026');
assert.equal(parsed.tried, 'Two emails');
assert.equal(parsed.name, 'Lee Park');
assert.equal(parsed.home, '12 Palm Way');
assert.equal(parseBindingBody(bindingDraft()).hoaName, '');

// 材料包：亚利桑那最多四项；内华达先寄挂号信；其它州指向 Injunctive relief。
const az = buildBindingPacket('zz9yy8xx', { state: 'Arizona', ...parsed, issues: ['a', 'b', 'c', 'd', 'e'] });
assert.match(az.subject, /^Your binding order packet: Desert Palms HOA \[FG-BO-zz9yy8xx\]$/);
assert.match(az.body, /4\. d/);
assert.doesNotMatch(az.body, /5\. e/);
assert.match(az.body, /You listed 5 issues/);
assert.match(az.body, /\$500 per issue/);
assert.match(az.body, /20 days/);
assert.doesNotMatch(az.body, /\n\n\n/);
const nv = buildBindingPacket('zz9yy8xx', { state: 'Nevada', ...parsed });
assert.match(nv.body, /certified mail, return receipt requested/);
assert.match(nv.body, /Form 530/);
assert.match(nv.body, /you wrote: March 2026/);
assert.match(nv.body, /1\. Fined me without a hearing/);
assert.doesNotMatch(nv.body, /\$/);
const oh = buildBindingPacket('zz9yy8xx', { state: 'Ohio', ...parseBindingBody('') });
assert.match(oh.subject, /packet: Ohio \[FG-BO-/);
assert.match(oh.body, /Injunctive relief/);
for (const x of [az, nv, oh]) assert.match(x.body, /General information, not legal advice/);

// 收信入口：只处理原始主题、不回自己的邮箱。
const sent = [];
const db = Object.assign(async () => [], {});
const deps = { db, sendPlain: async (to, m) => sent.push({ to, ...m }), mailbox: 'contact@fretgone.com' };
await handleBindingMail({ ref: 'zz9yy8xx', subject: bs, body, sender: 'lee@example.com' }, deps);
await handleBindingMail({ ref: 'zz9yy8xx', subject: `Re: ${bs}`, body, sender: 'lee@example.com' }, deps);
await handleBindingMail({ ref: 'zz9yy8xx', subject: bs, body, sender: 'contact@fretgone.com' }, deps);
assert.equal(sent.length, 1);
assert.equal(sent[0].to, 'lee@example.com');
assert.match(sent[0].body, /Desert Palms HOA \(Arizona\)/);

console.log('owner-powers tests passed');

// 罢免董事（2026-12-12 佛州 1yhxt4w）
{
  const m = await import('./owner-powers.mjs');
  assert.match(m.powerFor('remove-board', 'Arizona').mechanism.enforcement, /deemed removed/);
  assert.match(m.powerFor('remove-board', 'Nevada').mechanism.consequence, /35%/);
  assert.match(m.powerFor('remove-board', 'California').mechanism.deadline, /35 to 150 days/);
  assert.match(m.powerFor('remove-board', 'Florida').mechanism.trigger, /majority of all voting interests/);
  assert.equal(m.removalPetition({ state: 'Florida' }), '');
  assert.match(m.removalInvite({ state: 'Florida' }), /state's form: https:/);
  const sheet = m.removalPetition({ state: 'Arizona', community: 'Maple Court', directors: 'Pat Doe' });
  assert.match(sheet, /§33-1813/);
  assert.match(sheet, /Pat Doe/);
  assert.equal(sheet.split('\n').filter(x => /^\s?\d+\s{4}_/.test(x)).length, 25);
  assert.doesNotMatch(m.removalPetition({ state: 'Ohio' }), /§/);
  console.log('remove-board tests passed');
}
