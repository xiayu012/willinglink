import assert from 'node:assert/strict';
import { accessCutoffLetter } from './access-cutoff.mjs';

const blank = accessCutoffLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /My access to parts of the community has been shut off\./);
assert.doesNotMatch(blank, /restore the access I need/);
assert.match(blank, /by December 24, 2026:/);

const full = accessCutoffLetter({ what: ['door', 'garage'], cutOn: 'December 5', reason: 'my account is behind', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(full, /My access to the entry to my building or gate, my garage or parking space has been shut off on December 5, which I understand is because my account is behind\./);
assert.match(full, /I ask you to restore the access I need to get into my home, by December 24, 2026 at the latest/);
assert.match(full, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(full, /\.\./);
const pool = accessCutoffLetter({ what: ['amenities'], today: '2026-12-17' });
assert.doesNotMatch(pool, /restore the access I need/);
console.log('access-cutoff tests passed');
