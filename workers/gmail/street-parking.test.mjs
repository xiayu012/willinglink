import assert from 'node:assert/strict';
import { streetParkingLetter } from './street-parking.mjs';

const blank = streetParkingLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /I received a notice about parking on the street\. I would like to understand/);
assert.doesNotMatch(blank, /I understand that/);
assert.match(blank, /by December 31, 2026:/);

const full = streetParkingLetter({ street: 'Maple Lane', noticeOn: 'December 1', townSays: 'the town maintains Maple Lane as a public road', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(full, /I received a notice dated December 1 about parking on Maple Lane\./);
assert.match(full, /I understand that the town maintains Maple Lane as a public road\./);
assert.match(full, /not to fine me or to have my vehicle towed/);
assert.match(full, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(full, /\.\./);
console.log('street-parking tests passed');
