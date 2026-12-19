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
const nv = accessCutoffLetter({ never: true, what: ['permit'], item: 'my parking permit', asked: 'by email on July 2', car: 'blue Honda, ABC123', needBy: 'August 3', today: '2026-12-17' });
assert.match(nv, /have not been given my parking permit\. I asked before: by email on July 2\.[\s\S]*1\. Send me my parking permit[\s\S]*I need it by August 3\.[\s\S]*my car \(blue Honda, ABC123\) will not be ticketed or towed/);
assert.doesNotMatch(nv, /shut off|fee|December 24/);
assert.match(accessCutoffLetter({ never: true, item: 'parking permit' }), /not been given my parking permit\./);
assert.match(accessCutoffLetter({ never: true, what: ['amenities'], item: 'a pool key', fee: '$75' }), /it costs \$75\. Tell me the rule/);
assert.doesNotMatch(accessCutoffLetter({ never: true }), /towed|\[|\.\./);
console.log('access-cutoff tests passed');
