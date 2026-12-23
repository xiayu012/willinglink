import assert from 'node:assert/strict';
import { repairLetter } from './repair.mjs';
import { otherHome, throughSaid } from './through-home.mjs';

const today = '2026-12-23';
const a = { state: 'California', condo: true, problem: 'the dryer vent line is clogged and blows back into my dryer', through: 'the unit above mine', home: 'Unit 104', hoaName: 'Harbor Pines HOA', name: 'Ana', today };
const full = repairLetter({ ...a, visit: 'Thursday morning' });
assert.match(full, /5\. This work has to be done from inside the home above mine\. .*Please contact that owner now/);
assert.match(full, /6\. .*same visit could do both homes.*Cal\. Civ\. Code §4775\(a\)\(1\)/);
assert.match(full, /7\. Put every dryer vent in the building on one yearly cleaning/);
assert.match(full, /fire marshal/);
assert.match(full, /Notice the association can forward[\s\S]*To the owner,[\s\S]*the home below yours \(Unit 104\)[\s\S]*Thursday morning[\s\S]*Board of Directors, Harbor Pines HOA$/);
// 加州没有写明进门权的条文，不引；有的州引；不是公寓不引
assert.doesNotMatch(full, /gives the association access/);
assert.match(repairLetter({ ...a, state: 'Virginia' }), /§55\.1-1955, it gives the association access/);
assert.doesNotMatch(repairLetter({ ...a, condo: false }), /§/);
// 没说要从别人家干，信跟以前一样
const plain = repairLetter({ ...a, through: '' });
assert.doesNotMatch(plain, /Notice the association can forward|inside the home/);
// 不是排气管：不提着火、不提每年清
const pipe = repairLetter({ ...a, problem: 'the shared drain backs up', through: 'Unit 204' });
assert.match(pipe, /from inside Unit 204/);
assert.match(pipe, /To the owner of Unit 204,/);
assert.doesNotMatch(pipe, /fire|yearly/);
// 急的：不请他自己的人去够不着的地方
assert.match(repairLetter({ ...a, urgent: true }), /2\. Until then, may I have my own technician clear what can be reached from my side/);
assert.doesNotMatch(full, /\[|\.\./);

assert.equal(otherHome('Upstairs neighbor'), 'the home above mine');
assert.equal(otherHome('their unit'), 'a neighboring home');
assert.equal(throughSaid('I am told they need access to the attic or upstairs to clean the entire line out.'), 'the home above mine');
assert.equal(throughSaid('The neighbor below said I must clean my vents.'), '');
console.log('through-home tests passed');
