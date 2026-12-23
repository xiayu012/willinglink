import assert from 'node:assert/strict';
import { duesPrefill, saidAmounts } from './dues-prefill.mjs';

const said = 'Owners paid $480 a year from 2012 to 2024. The study says $797 a year, so dues are $1,797 a year.';
const raw = '480 | upkeep | roofs, siding and roads; $1,797 | upkeep, roofs, siding and roads |; 1,100 | half of it | the rest';
assert.equal(saidAmounts(raw, said), '480 | upkeep | roofs, siding and roads; $1,797 | upkeep, roofs, siding and roads |');
assert.deepEqual(duesPrefill({ now: '$480', amounts: saidAmounts(raw, said), per: 'year' }), { now: '40', tiers: [
  { cost: '40', does: 'upkeep', leaves: 'roofs, siding and roads' },
  { cost: '149.75', does: 'upkeep, roofs, siding and roads', leaves: '' },
] });
// 只说了一个新金额：把现在交的也列上，付什么留给他写。
assert.deepEqual(duesPrefill({ now: '90', amounts: '120 | the road', per: 'month' }).tiers, [{ cost: '90', does: '', leaves: '' }, { cost: '120', does: 'the road', leaves: '' }]);
assert.deepEqual(duesPrefill({}), { now: '', tiers: [] });
console.log('dues-prefill ok');
