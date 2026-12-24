import assert from 'node:assert/strict';
import { SWEEPS } from './law-sweeps.mjs';
import { LOSS_STATES, lossKind, lossLaw } from './insured-loss.mjs';
import { repairInsurerLetter, repairLetter } from './repair.mjs';

// 写进信的州，和扫查里记“有”的州必须一模一样
const sweep = SWEEPS.find((s) => s.topic.startsWith('公寓里协会必须投保的部分受损后'));
assert.deepEqual([...LOSS_STATES].sort(), Object.keys(sweep.where).filter((j) => sweep.where[j].has).sort());
for (const s of LOSS_STATES) {
  const f = lossLaw(s);
  assert.ok(f.law.includes(f.cite.match(/§\S+/)?.[0] ?? '605/13') || s === 'Puerto Rico', s);
  assert.doesNotMatch(f.law, /\[|\.\.|undefined/, s);
  // 条文没写“promptly”的州，信里不许说“尽快”
  assert.equal(/prompt/.test(f.law), f.kind === 'prompt', s);
}
assert.equal(lossLaw('constructor'), null);

// 什么算漏水火灾
assert.equal(lossKind('Water leaked through the wall'), 'water');
assert.equal(lossKind('the kitchen caught fire'), 'fire');
assert.equal(lossKind('hail broke the skylight'), 'storm');
for (const no of ['the smoke detector is broken', 'fire door will not close', 'no hot water', 'gas leak smell', 'cigarette smoke from next door', 'rotten deck', 'low water pressure', 'window lets in a draft']) assert.equal(lossKind(no), '', no);

// 乔治亚高层公寓（1pcf8kk）
const base = { problem: 'water leaked inside the wall next to my front door', where: 'Unit 1204', damage: 'the wood floor and trim are ruined', condo: true, name: 'Ana Ruiz', home: 'Unit 1204', today: '2026-12-23' };
const ga = repairLetter({ ...base, state: 'Georgia' });
assert.match(ga, /§44-3-94, unless the condominium instruments provide otherwise[\s\S]*floors and subfloors[\s\S]*\$5,000/);
assert.match(ga, /5\. If this damage has not been reported to the insurer of the association's master policy, report it now\.[^\n]*\n6\. Send me a copy[^\n]*five business days/);
assert.doesNotMatch(ga, /Tell me whether the association has reported this loss|\[/);
assert.doesNotMatch(repairLetter({ ...base, state: 'Georgia', problem: 'a fire started in the unit below', damage: 'burned cabinets' }), /44-3-107\(c\)/); // 五个工作日只管水

// 北卡公寓（bx25n1）
const nc = repairLetter({ ...base, state: 'North Carolina', urgent: true, cannot: 'live there' });
assert.match(nc, /§47C-3-113\(h\)[\s\S]*promptly by the association[\s\S]*common expense/);
assert.match(nc, /If my own home insurer pays for any of this, it may seek recovery from the association\./);
assert.doesNotMatch(nc, /I will report the damage to my own home insurer/);

// 编号连着，不重不漏
const many = repairLetter({ ...base, state: 'Georgia', noFunds: true, redo: true, selling: true });
assert.deepEqual([...many.matchAll(/^(\d+)\. /gm)].map((x) => +x[1]), [1, 2, 3, 4, 5, 6, 7, 8, 9]);

// 没有可引条文的州、还不知道哪个州：不写法条，照样请它报案、给保险证明
for (const state of ['California', '']) {
  const x = repairLetter({ ...base, state });
  assert.doesNotMatch(x, /§|Under /);
  assert.match(x, /certificate of insurance/);
}
// 波多黎各那条只管火灾
assert.doesNotMatch(repairLetter({ ...base, state: 'Puerto Rico' }), /129-2020/);
assert.match(repairLetter({ ...base, state: 'Puerto Rico', problem: 'a fire in the kitchen below' }), /129-2020/);

// 不是公寓、没有损坏、不是漏水火灾：信和以前一样，也没有给保险公司的一份
for (const x of [{ condo: false }, { damage: '' }, { problem: 'the balcony floor is rotten', damage: 'soft boards' }]) {
  const a = { ...base, state: 'Georgia', ...x };
  assert.doesNotMatch(repairLetter(a), /§|master policy/);
  assert.equal(repairInsurerLetter(a), null);
}

// 给业主自己保险公司的一份
const own = repairInsurerLetter({ ...base, state: 'North Carolina', urgent: true, cannot: 'live there' });
assert.match(own, /^To the claims department\n\nI am giving notice of damage to my condominium unit, Unit 1204\./);
assert.match(own, /What I cannot do because of it: I can't live there\./);
assert.match(own, /On December 23, 2026 I asked the association in writing[\s\S]*§47C-3-113\(h\)/);
assert.doesNotMatch(own, /\[|\.\.|undefined/);
assert.doesNotMatch(repairInsurerLetter({ ...base, state: 'Puerto Rico' }), /129-2020/);
console.log('insured loss tests passed');
