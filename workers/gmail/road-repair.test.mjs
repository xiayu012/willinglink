import assert from 'node:assert/strict';
import { repairDueEmail, repairJointItems, repairLetter, repairState } from './repair.mjs';
import { harmKind, isRoad, takeoverSaid, townshipLetter } from './road-repair.mjs';

// 哪些算修路，哪些不算
for (const x of ['more than 75 potholes', 'the private road is crumbling', 'our streets need repaving', 'cracked asphalt in the parking lot']) assert.ok(isRoad(x), x);
for (const x of ['street light is broken', 'snow not plowed on the road', 'the roof leaks', 'broken gate on the road', 'speeding on our road', 'water comes in at the balcony door']) assert.ok(!isRoad(x), x);
assert.ok(!isRoad('the balcony door leaks', '12 Oak Road'), '地址里的路名不算');
assert.ok(isRoad('big holes', 'the community roads'));

// u2sr8w
const a = { state: 'Pennsylvania', problem: 'more than 75 potholes', where: 'the community roads', redo: true, paidFor: 'two special assessments', damage: 'neck pain', today: '2026-12-23' };
const l = repairLetter(a);
assert.match(l, /potholes, on the community roads/);
assert.match(l, /road base and the drainage/);
assert.match(l, /holes on curves[\s\S]*guarantees in writing/);
assert.match(l, /one road plan[\s\S]*two written bids/);
assert.match(l, /how much was collected/);
assert.match(l, /causing harm: neck pain[\s\S]*liability insurer/);
assert.doesNotMatch(l, /home insurer|code enforcement|time when I can be there/, '脖子疼不归房屋保险，也不约上门');
assert.match(l, /fire marshal/);
assert.deepEqual([...l.matchAll(/^(\d+)\. /gm)].map((m) => +m[1]), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
assert.doesNotMatch(repairLetter({ ...a, redo: false }), /Earlier patches/, '没说补过就不说补过');
assert.equal([...repairLetter({ ...a, urgent: true }).matchAll(/temporary fix/g)].length, 0);
assert.equal(repairJointItems(a).length, 5);
assert.equal(harmKind('two flat tires'), 'car');

// 别的报修伤了人：不提房屋保险；房子坏了照旧
assert.doesNotMatch(repairLetter({ problem: 'broken stair', damage: 'I fell and hurt my knee' }), /home insurer/);
assert.match(repairLetter({ problem: 'roof leak', damage: 'the ceiling fell' }), /home insurer/);

// 镇里：说过才写
assert.equal(townshipLetter({}), null);
const said = 'The HOA asked to dissolve. The township will not take over the roads until they are up to code. What can I do?';
assert.equal(takeoverSaid(said), 'The township will not take over the roads until they are up to code.');
assert.equal(takeoverSaid('Can the township take over the roads?'), '');
assert.match(townshipLetter({ takeover: takeoverSaid(said) }), /one section at a time/);

// 到期那封
const st = repairState('Repair request — Pennsylvania (roads) [FG-RP-ab12cd34]');
const d = repairDueEmail('x', { state: st, sent_on: '2026-12-23' }).body;
assert.match(d, /lasting road repair[\s\S]*fire marshal/);
assert.doesNotMatch(d, /code enforcement|home insurer/);
assert.match(repairDueEmail('x', { state: 'California (roads)', sent_on: '2026-12-23' }).body, /§5915/);
console.log('road repair tests passed');
