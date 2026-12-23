// 坏的那层墙归谁（2026-12-23，r/HOA 1klj7rx）
import assert from 'node:assert/strict';
import { UNIT_LINE, unitLineLaw, whoseLines } from './unit-line.mjs';
import { repairJointItems, repairLetter } from './repair.mjs';
import { JURISDICTIONS } from './law-sweeps.mjs';
import sweep from './law-sweeps/unit-line.mjs';

// 规则表和 56 辖区记录对得上：记了“有”的才引，条号一致
for (const s of Object.keys(UNIT_LINE)) assert.ok(JURISDICTIONS.includes(s), s);
for (const s of JURISDICTIONS) {
  const [line = ''] = unitLineLaw(s, 'the plywood wall');
  assert.equal(Boolean(line), Boolean(sweep.where[s].has), s);
  if (line) assert.ok(sweep.where[s].has.startsWith(UNIT_LINE[s].cite), s);
  assert.doesNotMatch(line, /undefined|\.\.|\[| {2}|illegal|FretGone|—/, s);
}
// 只在说的是墙、地、顶时引；树、路灯不引
assert.deepEqual(unitLineLaw('Virginia', 'a dead tree by the parking lot'), []);
// 主墙那类州说的是地基、主墙、屋顶，室内地板不引
assert.deepEqual(unitLineLaw('New Jersey', 'my hardwood floor'), []);
assert.match(unitLineLaw('Maryland', 'wall')[0], /created on or after July 1, 1981, where walls/);
assert.doesNotMatch(unitLineLaw('New Jersey', 'foundation')[0], /unless/);

const shed = { state: 'Virginia', condo: true, problem: 'The outside wall of my attached shed is rotten from floor to ceiling and has a hole', theirWords: '"the boundary of the shed shall be the vertical plain of the unfinished interior of the wall".', readIt: 'my part ends at the line of the studs, so the plywood behind them is not mine', today: '2026-12-23' };
const l = repairLetter(shed);
assert.match(l, /our documents say: "the boundary of the shed shall be the vertical plain of the unfinished interior of the wall\."/);
assert.match(l, /My reading: my part ends at the line of the studs[\s\S]*§55\.1-1912\(2\)[\s\S]*unless the condominium instruments say otherwise[\s\S]*board itself to decide[\s\S]*plat[\s\S]*which layers[\s\S]*temporary cover/);
assert.doesNotMatch(l, /I will treat the repair as the association's|undefined|\.\."/);
// 独栋小区不引公寓法
assert.doesNotMatch(repairLetter({ ...shed, condo: false }), /55\.1-1912/);
// 没填那句话的，信照旧
assert.match(repairLetter({ ...shed, theirWords: '', readIt: '' }), /I will treat the repair as the association's/);
assert.equal(whoseLines({ state: 'Virginia', due: '2027-01-06' }), null);
// 文件本来就说归协会的（1ko1dyy 新泽西地基）
const nj = repairLetter({ state: 'New Jersey', condo: true, problem: 'Water comes through the foundation blocks', ourWords: 'The foundation is part of the common elements', today: '2026-12-23' });
assert.match(nj, /Our documents say: "The foundation is part of the common elements\."[\s\S]*46:8B-3\(d\)/);
assert.doesNotMatch(nj, /Who is responsible|temporary cover/);
// 同一句话管着每一家，邻居可以一起要答复
assert.match(repairJointItems({ problem: 'shed wall', theirWords: shed.theirWords })[0], /which the association repairs/);

// 坏的是管子：不引讲墙面的法，不问哪一层，不问盖不盖（2026-12-23，1lfokxn）
const pipe = { state: 'California', condo: true, theirWords: 'utility systems located wholly within the boundaries of a Unit and which service only that Unit', readIt: 'the leak is outside my walls', today: '2026-12-23' };
const wet = repairLetter({ ...pipe, problem: 'The water supply line to my unit is leaking under the sidewalk' });
assert.match(wet, /which length of the pipe or line[\s\S]*which side of my shutoff valve/);
assert.doesNotMatch(wet, /4185|finished surface|which layer|temporary cover/);
assert.match(repairLetter({ ...pipe, problem: 'The outside wall is rotten next to a drain pipe' }), /4185\(b\)[\s\S]*which layers[\s\S]*temporary cover/);
