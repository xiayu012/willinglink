import assert from 'node:assert/strict';
import { fineRule } from './fine-dispute-states.mjs';
import { letterText, parseDirectFineLetter } from './fine-dispute.mjs';
import { JURISDICTIONS, SWEEPS } from './law-sweeps.mjs';
import { aboutStreetParking, notACar, STREET_STATES, streetLines, streetRule } from './street-authority.mjs';
import { streetJointItems, streetParkingLetter } from './street-parking.mjs';
import { violationResponseLetter } from './violation-response.mjs';

const today = '2026-12-23';
const later = '2027-01-01';
const sweep = SWEEPS.find((s) => s.topic.startsWith('协会管不管得着公共街道'));
const TROUBLE = /undefined|null|\.\.|\[|; \./;

for (const s of JURISDICTIONS) {
  assert.equal(Boolean(sweep.where[s].has), STREET_STATES.includes(s), `${s}: 扫查记录和规则表不一致`);
  for (const condo of [false, true]) for (const vehicle of ['my car', "my brother's trailer"]) for (const day of [today, later]) {
    const r = streetRule(s, { condo, other: notACar(vehicle), today: day });
    const l = streetParkingLetter({ state: s, condo, vehicle, today: day });
    assert.doesNotMatch(l, TROUBLE, `${s} ${condo} ${vehicle}`);
    assert.equal(/§/.test(l), Boolean(r), `${s}: 有规定才引`);
    if (r) assert.ok(l.includes(r.law) && l.includes(r.close) && /^https:\/\//.test(r.url), s);
    assert.ok(streetJointItems({ state: s, condo, vehicle, today: day }).length >= 2);
    const v = violationResponseLetter({ state: s, condo, about: `parking ${vehicle} on the city street`, today: day });
    assert.equal(v.includes('On that point, please send me:'), Boolean(r), s);
    assert.doesNotMatch(v, TROUBLE, s);
  }
}

// 起因那个帖子：亚利桑那，拖车停在市政街道。要的是那次投票的记录，不断言协会一定没权
const az = streetParkingLetter({ state: 'Arizona', vehicle: "my brother's trailer", street: 'Main Street', townSays: 'the city owns the street and allows 48 hours', lawyer: true, hoaName: 'River HOA', today });
assert.match(az, /^To the Board of Directors and the manager, River HOA, and to the association's attorney\n\nI received a notice about parking my brother's trailer on Main Street\. I dispute/);
assert.match(az, /2\. If that was before January 1, 2015: the notice and minutes/);
assert.match(az, /If the street is public and there was no such vote, please withdraw/);
assert.equal(streetRule('Arizona', { condo: true }), null);
assert.match(streetJointItems({ state: 'Arizona', street: 'the city street in front of my house', today })[0], /parking on the city street, given/);
const fines = ["$100, 2026-11-02, my brother's trailer parked on the city street"];
const fd = letterText({ state: 'Arizona', kind: 'hoa', fines, hoaName: 'River' });
assert.match(fd, /§33-1818/);
assert.deepEqual(parseDirectFineLetter(fd), { hoaName: 'River', fines });
for (const s of STREET_STATES) if (fineRule(s, 'hoa') && !fineRule(s, 'hoa').none) assert.doesNotMatch(letterText({ state: s, kind: 'hoa', fines: ['$50, parked my car on the street'] }), TROUBLE, s);
// 别的罚款不带这一段
assert.doesNotMatch(letterText({ state: 'Arizona', kind: 'hoa', fines: ['$50, trash cans on the street'] }), /1818/);

// 不保护拖车和船的两个州
for (const s of ['Nevada', 'Florida']) {
  assert.ok(streetRule(s));
  assert.equal(streetRule(s, { other: true }), null);
}
// 明尼苏达：生效以前不要求撤销
assert.match(streetParkingLetter({ state: 'Minnesota', today }), /From January 1, 2027, if this community[\s\S]*stop applying this rule/);
assert.match(streetParkingLetter({ state: 'Minnesota', today: later }), /Since January 1, 2027[\s\S]*withdraw the notice/);

for (const x of ['parking on the city street', 'my car was parked on the street overnight', 'street parking', 'parked in the road', 'a trailer parked on a public road']) assert.ok(aboutStreetParking(x), x);
for (const x of ['parking on the grass', 'parked on a private street', 'trash cans on the street', 'parked in my driveway', 'the park near the road']) assert.ok(!aboutStreetParking(x), x);
assert.deepEqual(streetLines('Oregon', false, 'parked on the street'), []);
for (const x of ['a pickup truck', 'my car', 'an SUV']) assert.ok(!notACar(x), x);
for (const x of ['his RV', 'a boat', 'my work truck', 'utility trailer']) assert.ok(notACar(x), x);
console.log('street-authority tests passed');
