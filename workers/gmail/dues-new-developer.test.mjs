import assert from 'node:assert/strict';
import { newDeveloperCounsel, newDeveloperNotice } from './dues-new-developer.mjs';

const a = { known: 'About half of 1,000 homes do not pay', bought: 'two years ago, from an estate', services: 'water, roads and maintenance staff', paid: 'I paid the bills myself for several months', past: 'The estate did not collect dues for eight years', loan: 'I plan to lend the association money', today: '2026-12-23' };
const n = newDeveloperNotice(a);
assert.match(n, /took over this development \(two years ago, from an estate\)/);
assert.match(n, /does not ask you for anything from that time/);
assert.match(n, /by January 22, 2027/);
assert.match(n, /when owners elect directors/);
const c = newDeveloperCounsel(a);
assert.match(c, /I plan to lend the association money\. I would be on both sides/);
for (const x of [n, c, newDeveloperNotice({}), newDeveloperCounsel({})]) assert.doesNotMatch(x, /undefined|§|\.\.|  |foreclos/);
console.log('dues new developer ok');
