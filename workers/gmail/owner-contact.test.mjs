import assert from 'node:assert/strict';
import { doorPage, dutyLine, ownerContactLetter } from './owner-contact.mjs';

const tx = ownerContactLetter({ why: 'In the last freeze, pipes burst and hundreds of residents had no running water for days.', freeze: true, insurance: true, vehicles: true, replyTo: 'board@elm.example', state: 'Texas', condo: true, hoaName: 'Elm Court', name: 'Ana Reyes', role: 'President', today: '2026-12-23' });
assert.match(tx, /^To every owner in Elm Court\n/);
assert.match(tx, /often pay for it\. In the last freeze, pipes burst[^\n]*days\. We need/);
assert.match(tx, /reply to board@elm\.example by January 6, 2027 with:\n1\. [\s\S]*\n4\. If nobody lives[^\n]*heat stay on[\s\S]*\n5\. The make[\s\S]*\n6\. The name of the company that insures/);
assert.match(tx, /§82\.114\(e\) and \(f\)/);
assert.doesNotMatch(tx, /driver/i);
assert.match(tx, /Ana Reyes, President\nFor the board$/);
for (const [s, c] of [['Texas', false], ['Kansas', true], ['Ohio', false], ['Nevada', true], ['', false]]) assert.equal(dutyLine(/** @type {string} */ (s), /** @type {boolean} */ (c)), '', String(s));
for (const x of [ownerContactLetter(), doorPage().body, doorPage({ freeze: true }).body, ownerContactLetter({ state: 'Arizona' })]) assert.doesNotMatch(x, /\[|undefined|\.\.|FretGone| {2}|\n\n\n/);
const door = doorPage({ freeze: true, emergency: 'Summit at 555-0100', hoaName: 'Elm Court' }).body;
assert.match(door, /owners and tenants[\s\S]*unless the city or we ask you not to[\s\S]*call Summit at 555-0100\.[\s\S]*911 first/);
assert.doesNotMatch(doorPage().body, /freez/);
assert.match(dutyLine('Massachusetts', true), /§4\(6\)/);
console.log('owner-contact tests passed');
