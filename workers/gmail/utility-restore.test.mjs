import assert from 'node:assert/strict';
import { repairLetter } from './repair.mjs';
import { utilityOut } from './utility-restore.mjs';

for (const yes of ['The cold water in our kitchen is almost a trickle', 'low water pressure in the kitchen', "I didn't have much water pressure", 'our water pressure has dropped', 'We have been without heat for weeks', "I can't get normal cold water; the hot water isn't working", 'one leg of our power went out', 'no running water', 'the gas was shut off']) assert.equal(utilityOut(yes), true, yes);
for (const no of ['Water is leaking through the bathroom ceiling', 'no water damage yet', 'rain comes in at the balcony door', 'the gate does not work', 'my water heater closet door is broken', 'the garden is without trees']) assert.equal(utilityOut(no), false, no);

const facts = { problem: 'Cold water in our kitchen is almost a trickle', where: 'the kitchen', waiting: true, today: '2026-12-23' };
const ca = repairLetter({ ...facts, state: 'California', condo: true });
assert.match(ca, /§4775\(b\), the board must start the process of making those repairs within 14 days/);
assert.match(ca, /without a vote of the members, after a resolution with written findings\. If you believe this does not apply here/);
assert.match(ca, /5\. Tell me the date the board started[^\n]*[\s\S]*I was told this has to wait/);
assert.match(repairLetter({ ...facts, state: 'California', urgent: true, cannot: "I can't use any water" }), /This is urgent[\s\S]*5\. Tell me the date the board started/);
assert.match(repairLetter({ ...facts, state: 'Puerto Rico', condo: true }), /Act 129-2020[\s\S]*24 hours' notice/);
assert.doesNotMatch(repairLetter({ ...facts, state: 'Puerto Rico' }), /Act 129-2020/);
// 别的州、别的毛病，信照旧
assert.doesNotMatch(repairLetter({ ...facts, state: 'Ohio', condo: true }), /§|date the board started/);
assert.doesNotMatch(repairLetter({ problem: 'rain comes in at the balcony door', state: 'California' }), /4775/);
console.log('utility restore tests passed');

// 压力过高不是停水（1men94z）
assert.equal(utilityOut('the water pressure regulator is not working and pressure is about 100 PSI'), false);
assert.equal(utilityOut('water pressure is way too high'), false);
assert.equal(utilityOut('my water heater is not working'), false);
