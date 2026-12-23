import assert from 'node:assert/strict';
import { letterText, parseDirectFineLetter } from './fine-dispute.mjs';
import { vehicleRuleLetter } from './home-rules.mjs';
import { JURISDICTIONS, SWEEPS } from './law-sweeps.mjs';
import { violationResponseLetter } from './violation-response.mjs';
import { VEHICLE_LAW_STATES, vehicleLaw, vehicleLawFor, vehicleLawLines, vehicleLawNote } from './work-vehicle.mjs';

const today = '2026-12-23';
const sweep = SWEEPS.find((s) => s.topic.includes('work-vehicle.mjs'));

for (const s of JURISDICTIONS) {
  assert.equal(Boolean(sweep.where[s].has), VEHICLE_LAW_STATES.includes(s), `${s}: 扫查记录和规则表不一致`);
  for (const condo of [false, true]) {
    const f = vehicleLaw(s, condo);
    // 警车：有规定的都引；没有规定的，信和不填州时一样
    const letter = vehicleRuleLetter({ kind: 'work', vehicle: 'my assigned police car', where: 'in my driveway', state: s, condo, today });
    assert.doesNotMatch(letter, /undefined|\.\.|\[/, s);
    if (f) assert.ok(letter.includes(f.law) && letter.includes('withdraws its objection') && letter.includes('every other owner'), s);
    else assert.equal(letter, vehicleRuleLetter({ kind: 'work', vehicle: 'my assigned police car', where: 'in my driveway', today }), s);
    assert.equal(Boolean(vehicleLawNote({ state: s, condo })), Boolean(f), s);
    if (f) assert.match(f.url, /^https:\/\//);
  }
}

// 起因那个帖子：佛州，公司车，门上有标志
const car = { kind: 'work', vehicle: 'a white Toyota hatchback with my employer\'s logo on the doors', where: 'in my driveway', state: 'Florida', today };
assert.match(vehicleRuleLetter(car), /§720\.3075\(3\)\(d\)[\s\S]*regardless of any official insignia[\s\S]*1\. Confirm in writing[\s\S]*2\. Tell every other owner[\s\S]*share this letter with the other owners who park work vehicles/);
assert.doesNotMatch(vehicleRuleLetter({ ...car, condo: true }), /§/);
const about = 'my husband\'s company car with a logo in our driveway';
assert.match(violationResponseLetter({ state: 'Florida', about, today }), /§720\.3075\(3\)\(d\)[\s\S]*please tell them too\./);
assert.doesNotMatch(violationResponseLetter({ state: 'Florida', about, stance: 'fixed', today }), /720\.3075/);
const fines = ['$100, 2026-11-02, commercial vehicle in driveway'];
const fd = letterText({ state: 'Florida', kind: 'hoa', fines, hoaName: 'Lakeview' });
assert.match(fd, /720\.3075/);
assert.deepEqual(parseDirectFineLetter(fd), { hoaName: 'Lakeview', fines });

// 窄的州：普通工作车不引警车的法
for (const state of ['Arizona', 'Nevada', 'Colorado', 'New Jersey', 'Illinois']) assert.equal(vehicleLawFor({ state, kind: 'work', said: 'a Ford F-250 with my plumbing logo' }), null, state);
assert.ok(vehicleLawFor({ state: 'Nevada', said: 'my gas company truck' }));
assert.equal(vehicleLawFor({ state: 'New Jersey', said: 'my fire department truck' }), null);

// 不相干的都不引
for (const said of ['weeds in my front yard', 'my boat', 'a trailer in my driveway', 'a pickup with expired tags in my driveway', 'a contractor\'s work truck', 'my work truck parked on the street', 'parking on the grass', 'my trash cans', 'a sign with a logo', 'my work schedule', 'my car alarm'])
  assert.deepEqual(vehicleLawLines({ state: 'Florida', said }), [], said);
for (const kind of ['rv', 'boat', 'inoperable']) assert.equal(vehicleLawFor({ state: 'Utah', kind, said: 'work truck' }), null);
for (const said of ['my work truck', 'a pickup truck in my driveway', 'my van has company lettering', 'the rule says no trailers or commercial vehicles']) assert.ok(vehicleLawFor({ state: 'Utah', said }), said);
// 还没生效的写明日期
for (const s of ['Minnesota', 'Illinois']) assert.match(vehicleLaw(s).law, /[Ff]rom January 1, 2027/);
console.log('work-vehicle tests passed');
