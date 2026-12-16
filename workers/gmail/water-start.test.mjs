import assert from 'node:assert/strict';
import { WATER_CHOICES, waterRoute } from './water-start.mjs';

assert.equal(waterRoute('neighbor').href, '#neighbor-leak-preview');
assert.equal(waterRoute('roof_wall').href, '#repair-preview');
assert.equal(waterRoute('charged').href, '#account-dispute-preview');
assert.equal(waterRoute('own').href, ''); // 自己的东西：不指向任何信
assert.match(waterRoute('own').why, /insurance company first/);
assert.equal(waterRoute('nope'), null);
assert.equal(new Set(WATER_CHOICES.map((c) => c.id)).size, WATER_CHOICES.length);
for (const c of WATER_CHOICES) assert.ok(c.label && c.why, c.id);
console.log('water-start tests passed');
