import assert from 'node:assert/strict';
import { violationResponseLetter } from './violation-response.mjs';

const blank = violationResponseLetter({ today: '2026-12-18' });
assert.doesNotMatch(blank, /\[|\.\.|§/);
assert.match(blank, /^To the Board of Directors and the manager\n\nI am replying to the violation notice I received\.\n\nPlease send me, by January 1, 2027:/);
assert.match(blank, /3\. Exactly what I am expected to do, and by what date\.\n4\. What happens next/);
assert.match(blank, /please do not fine me/);

const full = violationResponseLetter({ stance: 'disagree', about: 'weeds in my front yard.', noticeDate: 'December 3, 2026', side: 'The plants are native wildflowers I planted in the bed, not weeds', hoaName: 'Oak HOA', name: 'Ana', home: '12 Elm St', today: '2026-12-18' });
assert.match(full, /I am replying to the violation notice dated December 3, 2026 about weeds in my front yard\.\nI do not believe I have broken a rule\.\nThe plants are native wildflowers I planted in the bed, not weeds\./);
assert.match(full, /2\. The evidence: any photo/);
assert.match(full, /\n\nAna\n12 Elm St$/);

const fixed = violationResponseLetter({ stance: 'fixed', hold: false, today: '2026-12-18' });
assert.match(fixed, /has already been corrected\./);
assert.match(fixed, /3\. Written confirmation that the matter is closed/);
assert.doesNotMatch(fixed, /4\. |do not fine me/);
assert.match(violationResponseLetter({ stance: 'unclear' }), /does not tell me clearly/);
const tx = violationResponseLetter({ stance: 'unclear', state: 'Texas', today: '2026-12-18' });
assert.match(tx, /in Texas, notice and a hearing before a fine are governed by Tex\. Prop\. Code §§209\.006, 209\.007\./);
assert.match(violationResponseLetter({ state: 'Texas', condo: true }), /Tex\. Prop\. Code §82\.102\(d\)/);
const scv = violationResponseLetter({ state: 'South Carolina', today: '2026-12-18' });
assert.match(scv, /S\.C\. Code §27-30-130\(A\)\(1\)[\s\S]*book and page or instrument number/);
assert.doesNotMatch(scv, /governed by/);
assert.doesNotMatch(violationResponseLetter({ state: 'South Dakota' }), /§|governed by/);
assert.doesNotMatch(violationResponseLetter({ state: 'Texas', stance: 'fixed' }), /governed by/);
const azv = violationResponseLetter({ state: 'Arizona', today: '2026-12-18' });
assert.match(azv, /§33-1803\(C\)[\s\S]*within ten business days/);
assert.doesNotMatch(azv, /are governed by/);
assert.doesNotMatch(violationResponseLetter({ state: 'Arizona', condo: true, today: '2026-12-18' }), /33-1803\(C\)/);
assert.match(violationResponseLetter({ state: 'Arizona', condo: true, today: '2026-12-18' }), /chapter 9, §33-1242\(B\)[\s\S]*§33-1242\(D\)/);
const was = violationResponseLetter({ stance: 'before', about: 'the roof color', bought: 'March 2021', today: '2026-12-18' });
assert.match(was, /already like this when I bought the home\. I did not make this change\.\nI bought it on March 2021\./);
assert.match(was, /5\. What your file for this address shows[\s\S]*6\. Whether the board will leave it as it is/);
const ok = violationResponseLetter({ stance: 'approved', approvedOn: 'June 4, 2024', today: '2026-12-18' });
assert.match(ok, /The approval is dated June 4, 2024\. I attach a copy, in case it is not in your files\.[\s\S]*5\. Exactly how what was done differs/);
assert.doesNotMatch(violationResponseLetter({ stance: 'approved' }), /send you a copy/);
assert.match(violationResponseLetter({ stance: 'notme', state: 'Arizona' }), /This was not me or anyone in my home\.[\s\S]*5\. How this was connected to my home\./);
console.log('violation-response tests passed');
assert.match(violationResponseLetter({ stance: 'theirs' }), /association's to maintain[\s\S]*5\. The provision of the governing documents that makes this my responsibility/);

{
  const out = violationResponseLetter({ stance: 'disagree', side: "I hold the developer's certificate of compliance for the home. I have not changed the tank" });
  assert.match(out, /I attach a copy, in case it is not in your files\. If it covers what the notice describes, please withdraw/);
  assert.doesNotMatch(violationResponseLetter({ stance: 'disagree', side: 'The tank was always there' }), /I attach a copy/);
}
