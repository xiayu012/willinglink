import assert from 'node:assert/strict';
import { ARIZONA_PETITION, FIELD_LABELS, POWERS, POWER_IDS, POWER_STATES, askLine, bindingDraft, bindingSubject, citedStates, powerFor, powerLetterDraft, powerLetterSubject } from './owner-powers.mjs';
import { parseSpecialMeetingBody, parseSpecialMeetingSubject } from './special-meeting.mjs';
import { bindingReference, buildBindingPacket, handleBindingMail, parseBindingBody, parseBindingSubject } from './binding-order.mjs';

// 六个功能，名字直接说要干成的事（不叫 petition）。
assert.deepEqual(POWER_IDS, ['reverse-rule', 'hold-meeting', 'hold-election', 'reject-budget', 'hoa-audit', 'binding-order']);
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
assert.deepEqual(citedStates('reject-budget'), ['Washington', 'Colorado', 'Rhode Island', 'Utah']);
assert.match(powerFor('reject-budget', 'Rhode Island').mechanism.deadline, /14 to 30 days/);
assert.deepEqual(citedStates('binding-order'), ['Arizona', 'Nevada', 'Florida', 'Hawaii', 'Puerto Rico']);
// 有部门受理但不能下命令的州：照实说，也给材料包；没有的州仍指向法院
assert.match(powerFor('binding-order', 'Virginia').intro, /No state agency here can order[^]*Ombudsman[^]*30 days[^]*\$25/);
assert.equal(powerFor('binding-order', 'Virginia').office, true);
assert.equal(powerFor('binding-order', 'Ohio').office, false);
assert.match(buildBindingPacket('zz9yy8xx', { state: 'Florida', issues: ['x'], hoaName: 'Bay Court', name: 'Ann' }).body, /condominiums only[^]*STEP 2/);
assert.match(buildBindingPacket('zz9yy8xx', { state: 'Ohio', issues: ['x'] }).body, /have not found a state agency in Ohio/);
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
// 亚利桑那申诉费：照抄现行表（Rev. 08/2026）的总价，说明页面写法不同、付款前确认；不用单价乘项数。
const azPlan = powerFor('binding-order', 'Arizona');
assert.match(azPlan.tip, /\$800.*\$1,600.*\$2,400.*\$3,000/);
assert.match(azPlan.tip, /Rev\. 08\/2026/);
assert.match(azPlan.tip, /Confirm the fee with the Department before you pay/);
assert.doesNotMatch(azPlan.mechanism.consequence, /\$/);
assert.deepEqual(ARIZONA_PETITION.fees, ['$800', '$1,600', '$2,400', '$3,000']);
assert.doesNotMatch(JSON.stringify(azPlan), /\$3,200/);
// 内华达：发现或理应发现后一年（NRS 116.760(1)、Form 530）。
assert.match(powerFor('binding-order', 'Nevada').mechanism.deadline, /should reasonably have discovered/);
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
// 长事项不再被静默丢掉：超过 400 字符的原文照留，第 11 项以后也留着。
const longIssue = `Fined me without a hearing ${'and kept adding late fees '.repeat(20)}`.trim();
assert.ok(longIssue.length > 400);
const many = Array.from({ length: 12 }, (_, i) => `Issue ${i + 1}`);
const longParsed = parseBindingBody(bindingDraft({ hoa: 'Desert Palms HOA', issues: [longIssue, ...many].join('\n') }));
assert.equal(longParsed.issues[0], longIssue);
assert.equal(longParsed.issues.length, 13);
// 邮件客户端把长行折成几行时，续行接回同一项。
assert.deepEqual(parseBindingBody(`What the HOA did wrong (one issue per line):\n- ${longIssue.slice(0, 200)}\n${longIssue.slice(200)}\n\nHOA name: X`).issues, [`${longIssue.slice(0, 200)} ${longIssue.slice(200)}`]);
const nvLong = buildBindingPacket('zz9yy8xx', { state: 'Nevada', ...longParsed });
assert.ok(nvLong.body.includes(`1. ${longIssue}`));
assert.match(nvLong.body, /13\. Issue 12/);

// 材料包：亚利桑那最多四项；内华达先寄挂号信；其它州指向 Injunctive relief。
const az = buildBindingPacket('zz9yy8xx', { state: 'Arizona', ...parsed, issues: ['a', 'b', 'c', 'd', 'e'] });
assert.match(az.subject, /^Your binding order packet: Desert Palms HOA \[FG-BO-zz9yy8xx\]$/);
assert.match(az.body, /4\. d/);
assert.doesNotMatch(az.body, /5\. e/);
assert.match(az.body, /You listed 5 issues/);
assert.match(az.body, /1 issue \$800, 2 issues \$1,600, 3 issues \$2,400, 4 issues \$3,000/);
assert.match(az.body, /still says \$500 per issue\. Confirm the fee with the Department before you pay/);
assert.ok(az.body.includes(ARIZONA_PETITION.formUrl));
assert.match(az.body, /20 days/);
assert.doesNotMatch(az.body, /\n\n\n/);
const nv = buildBindingPacket('zz9yy8xx', { state: 'Nevada', ...parsed });
assert.match(nv.body, /certified mail, return receipt requested/);
assert.match(nv.body, /Form 530/);
assert.match(nv.body, /you wrote: March 2026/);
assert.match(nv.body, /or should reasonably have found out/);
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
