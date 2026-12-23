import assert from 'node:assert/strict';
import { WHO_ORDERED, billToBoard, billToContractor } from './contractor-bill.mjs';
import { ACCESS_STATES, accessLine } from './unit-access-damage.mjs';
import { unauthorizedWorkLetter } from './unauthorized-work.mjs';
import { SWEEPS } from './law-sweeps.mjs';

for (const ordered of ['', ...Object.keys(WHO_ORDERED)]) {
  for (const f of [billToBoard, billToContractor]) {
    const l = f({ ordered });
    assert.doesNotMatch(l, /\[|undefined|FretGone|\n\n\n|\.\./i, `${f.name} ${ordered}`);
    assert.doesNotMatch(l, /did not sign|§/, '没说过的不替业主说');
  }
}
const cz6psg = { state: 'Colorado', contractor: 'Summit Roofing', amount: '$1,800', work: 'drywall and repainting', ordered: 'hoa', unsigned: true, inside: true, cause: 'They cut out bedroom drywall to trace a leak from the balcony above.', promised: 'about $900', others: true, hoaName: 'Alder Court HOA', name: 'Dana', home: '14 Alder Court', today: '2026-12-23' };
const board = billToBoard(cz6psg);
assert.match(board, /Summit Roofing has sent me a bill for \$1,800 for drywall and repainting\. The association sent them to do this work\. I did not sign/);
assert.match(board, /§38-33\.3-307\(1\)[\s\S]*by January 6, 2027:[\s\S]*pay this bill directly[\s\S]*exact words of the provision[\s\S]*Other homes[\s\S]*small claims/);
const crew = billToContractor(cz6psg);
assert.match(crew, /so the bill should go to them[\s\S]*not a complaint about your work[\s\S]*corrected bill[\s\S]*do not add late charges/);
assert.doesNotMatch(crew, /§/);
// 业主自己叫的：不说是协会派来的，也不要求把账改寄给协会。
const own = { ...cz6psg, ordered: 'me', unsigned: false };
assert.doesNotMatch(billToBoard(own) + billToContractor(own), /sent them to do|sent you to do|owe you nothing|need to know who ordered/);
assert.match(billToBoard(own), /or repay me for it/);

// 法条按小区种类挑；没有的州、另一种小区不写。
assert.equal(ACCESS_STATES.length, 28);
assert.match(accessLine('Texas', true), /§82\.107/);
assert.equal(accessLine('Texas', false), '');
assert.match(accessLine('Ohio', false), /5312\.08/);
assert.equal(accessLine('Ohio', true), '');
assert.match(accessLine('North Carolina', true), /47C/);
assert.match(accessLine('North Carolina', false), /47F/);
for (const s of ['Hawaii', 'Florida', 'constructor', '']) assert.equal(accessLine(s, true), '');
const sweep = SWEEPS.find((s) => s.topic.startsWith('为修公共部位进了业主家里'));
for (const s of ACCESS_STATES) assert.ok(sweep?.where[s].has, s);

const work = { damage: 'a hole in my ceiling', entry: true, state: 'Virginia', condo: true };
assert.match(unauthorizedWorkLetter(work), /§55\.1-1955/);
assert.doesNotMatch(unauthorizedWorkLetter({ ...work, entry: false }), /§/);
assert.doesNotMatch(unauthorizedWorkLetter({ ...work, damage: '' }), /§/);
console.log('contractor bill tests passed');
