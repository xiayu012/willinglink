import assert from 'node:assert/strict';
import { familyCalls, forAnotherHome, helpOffered, noticeSaid, residentFamilyLetter, residentFrail, residentNoticeMemo, withoutHealth } from './resident-notice.mjs';
import { conflictNoticeLetter } from './conflict-notice.mjs';

const said = "I'm on the board of my HOA in Arizona. We have a 94-year-old resident who is on hospice and housebound. She got a landscaping violation letter for missing a tree. The CC&Rs require 2 trees for her lot size. She has 16 shrubs and 1 tree. Her daughter asked me for help. The president said if I won't help he'll plant it himself.";
assert.ok(forAnotherHome(said));
assert.ok(!forAnotherHome("I'm on the board of my HOA. I got a violation notice about my fence."));
assert.ok(!forAnotherHome('My neighbor got a violation notice and asked me about it.'));
assert.ok(residentFrail(said) && helpOffered(said));
assert.ok(!helpOffered('He will plant trees along the lake next year.'));
assert.equal(familyCalls(said), 'my mother');
assert.equal(noticeSaid(said), 'She got a landscaping violation letter for missing a tree. The CC&Rs require 2 trees for her lot size. She has 16 shrubs and 1 tree.');
assert.equal(withoutHealth('She is on hospice. She has 1 tree.'), 'She has 1 tree.');

const memo = residentNoticeMemo({ issue: said, helper: true, state: 'Arizona', today: '2026-12-23' });
assert.match(memo, /missing a tree[\s\S]*already offered to do it, and I suggest we accept[\s\S]*A\.R\.S\. §10-3822/);
assert.doesNotMatch(memo, /hospice|housebound|94|lakes|\.\./);
assert.match(residentNoticeMemo({ issue: 'One tree is missing', today: '2026-12-23' }), /by volunteers or by the association's contractor/);

const fam = residentFamilyLetter({ person: 'my mother', helper: true, state: 'Arizona', today: '2026-12-23' });
assert.match(fam.body, /my mother needs because of a disability[\s\S]*let the person who offered do the work[\s\S]*§3604/);
assert.doesNotMatch(fam.body, /\.\./);

const c = conflictNoticeLetter({ connection: 'the president is paid to maintain the lakes', director: true, state: 'Arizona', today: '2026-12-23' });
assert.match(c, /as a member of the board/);
assert.doesNotMatch(c, /I will send this letter to the other owners/);
assert.match(conflictNoticeLetter({ connection: 'the president is paid to maintain the lakes', today: '2026-12-23' }), /I will send this letter to the other owners/);
console.log('resident notice ok');
