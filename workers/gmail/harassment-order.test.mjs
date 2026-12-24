import assert from 'node:assert/strict';
import { ASKS, harassmentStatement, orderFor, partnerCase } from './harassment-order.mjs';
import { HARASSMENT_FORMS } from './harassment-forms.mjs';
import { harassmentStartMail, harassmentWitnessMail } from './harassment-mail.mjs';
import { HARASSMENT_ORDERS } from './harassment-order-states.mjs';
import { JURISDICTIONS, SWEEPS } from './law-sweeps.mjs';

const l = harassmentStatement({ state: 'California', other: 'Pat Doe', relation: 'HOA president who lives four houses down', incidents: 'On May 6 Pat said her daughter would swerve into my son next time', fear: 'I no longer let the children play outside', police: 'Report 23-100, May 6', asks: ['contact', 'family'], name: 'A. Reed' });
assert.match(l, /civil harassment restraining order[\s\S]*Pat Doe[\s\S]*swerve into my son next time\.[\s\S]*Report 23-100[\s\S]*1\. Not contact me[\s\S]*2\. Not contact or come near/);
assert.doesNotMatch(l, /§|\.\.|\[|undefined|FretGone|lawyer/);
// 没读到法条的地方照样能写；没填的整句省掉。
const bare = harassmentStatement({ state: 'New York', incidents: 'He pounds on my door at night' });
assert.equal(orderFor('New York'), null);
assert.match(bare, /court order to stop threats/);
assert.doesNotMatch(bare, /Police|undefined|saw or heard|\.\./);
assert.ok(bare.includes(ASKS.contact) && bare.includes(ASKS.away));
// 经过还没填时，不留一个空标题。
assert.doesNotMatch(harassmentStatement({ state: 'Tennessee' }), /What happened:/);
// 表里的州和 56 辖区扫查记录必须一致。
const sweep = SWEEPS.find((s) => s.topic.startsWith('没有家庭关系的人'));
for (const j of JURISDICTIONS) assert.equal(!!HARASSMENT_ORDERS[j], !!sweep.where[j].has, j);
// 有这种命令的地方都要有官方表格的去处（加州由我们直接填）；每一栏都说得出抄哪一段，信里不留坏字。
const full = { other: 'Pat Doe', relation: 'next door', incidents: 'Notes on my door every day since May 1', latest: 'June 2, a note signed with another neighbor’s name', fear: 'I stopped using the front door', told: 'I wrote to stop on May 3', police: 'Report 7', witnesses: 'Lee', proof: '14 notes', name: 'Dana' };
for (const j of Object.keys(HARASSMENT_ORDERS).filter((x) => x !== 'California')) {
  const f = HARASSMENT_FORMS[j];
  assert.ok(f?.form && f.sign && (f.url === '' || /^https:\/\/\S+$/.test(f.url)), j);
  for (const d of [full, { incidents: 'Notes on my door' }]) {
    const x = harassmentStatement({ state: j, ...d });
    assert.match(x, /I ask the court[\s\S]*FOR YOU, NOT FOR THE COURT/, j);
    assert.doesNotMatch(x, /§|\.\.|\[|undefined|FretGone|lawyer/, j);
    if (f.rows) for (const k of ['me', 'other', 'asks']) assert.ok(f.rows.some((r) => r[1] === k), `${j} ${k}`);
  }
  assert.doesNotMatch(harassmentStatement({ state: j, ...full }), /not told us/, j);
}
for (const j of Object.keys(HARASSMENT_FORMS)) assert.ok(HARASSMENT_ORDERS[j], j);
const tn = harassmentStatement({ state: 'Tennessee', ...full });
assert.match(tn, /Item 6, describe what happened: copy “What happened” and “The most recent time” above/);
assert.match(tn, /notary/);
assert.doesNotMatch(harassmentStatement({ state: 'California', ...full }), /FOR YOU/);

// 发给邻居的信不点对方的名，说清给谁看、可以不答。
process.env.FRETGONE_MATTER_SECRET ||= 'test';
const c = { ref: 'a1b2c3d4e5', stage: 'evidence', hoa_name: null, data: { evidence: true, evidenceFor: 'harassment', observed: 'What has been happening at my home', name: 'Dana' } };
const w = harassmentWitnessMail(c, 'a'.repeat(20), 'Dana');
assert.match(w.body, /police and the court with your name/);
assert.match(w.body, /You do not have to answer/);
assert.match(w.body, /did not write it/);
assert.doesNotMatch(w.body, /harass|undefined|lawyer|association/i);
assert.match(harassmentStartMail(c, 'b'.repeat(20)).body, /Nobody else has been contacted/);
console.log('harassment-order tests passed');

// 前任、伴侣走家暴保护令（读帖 y24loy）。
assert.ok(partnerCase('my daughter\'s ex-boyfriend', ''));
assert.ok(partnerCase('', 'My ex came to the gate at 3am'));
assert.ok(partnerCase('husband', ''));
assert.ok(!partnerCase("the HOA president's wife", 'He yelled at my husband'));
assert.ok(!partnerCase('ex-president of the board', 'my ex neighbor keeps filming'));
assert.ok(!partnerCase('neighbor', 'He is the ex-treasurer'));
