import assert from 'node:assert/strict';
import { authorityRequestLetter } from './authority-request.mjs';

const blank = authorityRequestLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /^To the Board of Directors and the manager\n\nI am asking the association to show, in writing, the authority under which it requires my home to belong to it and pay assessments\./);
assert.match(blank, /Please send me, by 2026-12-31:/);
assert.match(blank, /1\. A copy of the recorded declaration/);
assert.match(blank, /4\. The provision that authorizes/);
assert.doesNotMatch(blank, /5\. |My deed|formed or began/);

const full = authorityRequestLetter({ amount: '$1,250.50', noDeed: true, newlyFormed: true, hoaName: 'Oak HOA', name: 'Ana', home: '12 Elm St', today: '2026-12-17' });
assert.match(full, /pay the \$1,250\.5 it has asked for\./);
assert.match(full, /5\. An itemized statement showing how the \$1,250\.5 was calculated\./);
assert.match(full, /My deed and the documents I received at closing do not mention the association\./);
assert.match(full, /formed or began collecting after I bought my home\./);
assert.match(full, /do not record a lien/);
assert.match(full, /\n\nAna\n12 Elm St$/);
assert.doesNotMatch(authorityRequestLetter({ amount: 'about 1k', today: '2026-12-17' }), /\$/);
assert.doesNotMatch(full, /\.\./);
assert.match(authorityRequestLetter({ leave: true, today: '2026-12-18' }), /\n5\. The provision, if any, that allows a lot to be withdrawn from the association/);
assert.match(authorityRequestLetter({ leave: true, amount: '500', today: '2026-12-18' }), /\n6\. The provision, if any, that allows a lot to be withdrawn/);
assert.doesNotMatch(authorityRequestLetter({ today: '2026-12-18' }), /withdrawn/);
console.log('authority-request tests passed');
