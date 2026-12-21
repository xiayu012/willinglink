import assert from 'node:assert/strict';
import { neighborBoardLetter, neighborLeakLetter } from './neighbor-leak.mjs';

const blank = neighborLeakLetter({ today: '2026-12-16' });
assert.doesNotMatch(blank, /\[/);
assert.match(blank, /^To my neighbor,\n\nI am writing about water coming into my home from the unit above\./);
assert.match(blank, /1\. Reply in writing by December 23, 2026\./);
assert.match(blank, /claim number/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /copy to the board/);
assert.doesNotMatch(blank, /own insurance company/);

const full = neighborLeakLetter({ neighbor: 'Ms. Lee', unit: 'Unit 4B', firstNoticed: 'December 10', symptoms: 'a wet stain on the bathroom ceiling', damage: 'peeling paint', evidence: 'dated photos and a moisture reading', access: 'weekdays after 5 p.m.', ownInsurer: true, copyBoard: true, hoaName: 'Bay Vista HOA', name: 'Ana Ruiz', home: 'Unit 3B', urgent: true, today: '2026-12-16' });
assert.match(full, /^Dear Ms\. Lee,\n/);
assert.match(full, /from the unit above \(Unit 4B\)/);
assert.match(full, /I first noticed it on December 10\./);
assert.match(full, /Reply in writing by December 18, 2026\./);
assert.match(full, /shut off the water to your unit/);
assert.match(full, /You can reach me weekdays after 5 p\.m\./);
assert.match(full, /I have also told my own insurance company\./);
assert.match(full, /copy to the board of Bay Vista HOA/);
assert.match(full, /\n\nAna Ruiz\nUnit 3B$/);
assert.doesNotMatch(full, /\.\./);

const il = neighborBoardLetter({ state: 'Illinois', condo: true, today: '2026-12-16' });
assert.match(il, /765 ILCS 605\/18\.4\(j\)/);
assert.doesNotMatch(neighborBoardLetter({ state: 'Illinois', condo: false, today: '2026-12-16' }), /ILCS/);
assert.doesNotMatch(neighborBoardLetter({ state: 'Texas', condo: true, today: '2026-12-16' }), /ILCS/);
assert.doesNotMatch(il, /\[/);
assert.match(il, /by December 23, 2026/);
console.log('neighbor-leak tests passed');
