import assert from 'node:assert/strict';
import { JURISDICTIONS } from './law-sweeps.mjs';
import { OLD_DUES_STATES, oldDuesAsks, oldDuesRule, oldDuesStep } from './old-dues.mjs';
import sweep from './law-sweeps/old-dues-lien.mjs';

const today = '2026-12-23';
const law = (state, condo = false, day = today) => oldDuesAsks({ state, condo, today: day }).at(-2);
assert.match(law('Washington'), /created on or after July 1, 2018.*six years/);
assert.match(law('Washington', true), /64\.34.*my personal liability.*three years/);
assert.match(law('Pennsylvania'), /collect the debt.*four years/);
assert.match(law('Georgia'), /four years/);
assert.match(law('Georgia', false, '2027-01-02'), /six years/);
assert.match(law('Virginia'), /filed within 12 months/);
assert.match(law('Alaska'), /^Under AS/);
assert.doesNotMatch(law('Texas'), /§/, '没读到期限的州不引法条');
const texas = oldDuesAsks({ state: 'Texas', today });
assert.match(texas[0], /recorded declaration/);
assert.match(texas.at(-1), /does not admit/);
assert.doesNotMatch(texas.join(' '), /let me pay/, '信里不替业主认账、不先答应付');
assert.equal(oldDuesRule('Alabama'), null, '阿拉巴马那条只管公寓');
for (const s of OLD_DUES_STATES) {
  assert.ok(JURISDICTIONS.includes(s) && sweep.where[s].has, `${s}：信里写了，普查里也要有`);
  for (const condo of [false, true]) for (const x of [...oldDuesAsks({ state: s, condo, today }), oldDuesStep(s, condo, today).text]) assert.doesNotMatch(x, /undefined|null|\.\.|  /, s);
}
console.log('old dues ok');
